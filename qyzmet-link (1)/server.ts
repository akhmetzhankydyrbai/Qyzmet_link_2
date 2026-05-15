import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import Database from 'better-sqlite3';
import { Telegraf, Context, Markup } from 'telegraf';
import * as dotenv from 'dotenv';
import multer from 'multer';

dotenv.config();

const db = new Database('database.db');

// Ensure uploads directory exists
const uploadsDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Multer setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

const app = express();
app.use(express.json());
app.use('/uploads', express.static('uploads'));
db.exec(`
  CREATE TABLE IF NOT EXISTS vendors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    item TEXT,
    price TEXT,
    table_number TEXT,
    image_url TEXT,
    bot_password TEXT UNIQUE,
    telegram_id INTEGER,
    status TEXT DEFAULT 'online', -- online, coming, busy, dnd
    status_message TEXT,
    last_call_time INTEGER DEFAULT 0,
    products TEXT -- JSON string: [{name: string, price: string}]
  )
`);

// Migration: Add image_url if it doesn't exist
try {
  db.prepare("SELECT image_url FROM vendors LIMIT 1").get();
} catch (e) {
  try {
    db.prepare("ALTER TABLE vendors ADD COLUMN image_url TEXT").run();
    console.log("Added image_url column to vendors table");
  } catch (err) {}
}

// Migration: Add products if it doesn't exist
try {
  db.prepare("SELECT products FROM vendors LIMIT 1").get();
} catch (e) {
  try {
    db.prepare("ALTER TABLE vendors ADD COLUMN products TEXT").run();
    console.log("Added products column to vendors table");
    
    // Migrate existing item/price to products array
    const vendors = db.prepare("SELECT id, item, price FROM vendors").all();
    for (const v of vendors as any) {
        if (v.item) {
            const products = JSON.stringify([{ name: v.item, price: v.price || '0' }]);
            db.prepare("UPDATE vendors SET products = ? WHERE id = ?").run(products, v.id);
        }
    }
  } catch (err) {}
}

// Upload endpoint
app.post('/api/admin/upload', upload.single('image'), (req: any, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Файл жүктелмеді' });
  }
  const imageUrl = `/uploads/${req.file.filename}`;
  res.json({ imageUrl });
});

const botToken = process.env.TELEGRAM_BOT_TOKEN;
let bot: Telegraf<Context> | null = null;

// ... setup bot handlers (moved to setupBotHandlers)

// API Routes
app.get('/api/vendors', (req, res) => {
  const vendors = db.prepare('SELECT id, name, item, price, table_number, image_url, status, status_message, last_call_time, products FROM vendors').all();
  res.json(vendors.map((v: any) => ({
    ...v,
    products: v.products ? JSON.parse(v.products) : (v.item ? [{name: v.item, price: v.price}] : [])
  })));
});

app.post('/api/admin/login', (req, res) => {
  const { password } = req.body;
  if (password === process.env.ADMIN_PASSWORD) {
    res.json({ success: true });
  } else {
    res.status(401).json({ success: false });
  }
});

app.get('/api/admin/vendors', (req, res) => {
  const vendors = db.prepare('SELECT * FROM vendors').all();
  res.json(vendors.map((v: any) => ({
    ...v,
    products: v.products ? JSON.parse(v.products) : (v.item ? [{name: v.item, price: v.price}] : [])
  })));
});

app.post('/api/admin/vendors', (req, res) => {
  const { name, products, table_number, bot_password, image_url } = req.body;
  const productsStr = JSON.stringify(products || []);
  const firstItem = products?.[0]?.name || '';
  const firstPrice = products?.[0]?.price || '';
  try {
    db.prepare('INSERT INTO vendors (name, item, price, table_number, bot_password, image_url, products) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(name, firstItem, firstPrice, table_number, bot_password, image_url, productsStr);
    res.json({ success: true });
  } catch (e) {
    res.status(400).json({ error: 'Пароль бірегей болуы керек' });
  }
});

app.delete('/api/admin/vendors/:id', async (req, res) => {
  const vendorId = req.params.id;
  const vendor = db.prepare('SELECT telegram_id FROM vendors WHERE id = ?').get(vendorId) as any;
  
  if (vendor && vendor.telegram_id && bot) {
    try {
      await bot.telegram.sendMessage(vendor.telegram_id, '🛑 Сіздің аккаунтыңыз жүйеден өшірілді.');
    } catch (e) {
      console.error('Notification failed for deleted vendor:', e);
    }
  }
  
  db.prepare('DELETE FROM vendors WHERE id = ?').run(vendorId);
  res.json({ success: true });
});

app.put('/api/admin/vendors/:id', (req, res) => {
  const { name, products, table_number, bot_password, image_url } = req.body;
  const productsStr = JSON.stringify(products || []);
  const firstItem = products?.[0]?.name || '';
  const firstPrice = products?.[0]?.price || '';
  
  try {
    db.prepare('UPDATE vendors SET name = ?, item = ?, price = ?, table_number = ?, bot_password = ?, image_url = ?, products = ? WHERE id = ?')
      .run(name, firstItem, firstPrice, table_number, bot_password, image_url, productsStr, req.params.id);
    res.json({ success: true });
  } catch (e) {
    res.status(400).json({ error: 'Қате: пароль бірегей болуы керек' });
  }
});

app.post('/api/call-vendor', async (req, res) => {
  const { vendorId } = req.body;
  const vendor = db.prepare('SELECT * FROM vendors WHERE id = ?').get(vendorId) as any;
  
  if (!vendor || !vendor.telegram_id || vendor.status === 'dnd' || vendor.status === 'busy') {
    return res.json({ success: false, message: 'Сатушы қазір бос емес немесе тіркелмеген' });
  }

  if (bot) {
    const message = `🔔 Клиент сізді шақырып жатыр!\nҮстел: ${vendor.table_number}`;
    const keyboard = Markup.inlineKeyboard([
      [Markup.button.callback('Келе жатырмын', 'i_am_coming')],
      [Markup.button.callback('Бос емеспін', 'i_am_busy')],
      [Markup.button.callback('Тоқтату', 'stop_spam')]
    ]);

    try {
      await bot.telegram.sendMessage(vendor.telegram_id, message, keyboard);
      
      // Auto-busy after 1 min if no response
      setTimeout(async () => {
          const v = db.prepare('SELECT status FROM vendors WHERE id = ?').get(vendorId) as any;
          if (v && v.status === 'online') {
              db.prepare("UPDATE vendors SET status = 'busy', status_message = 'Жауап бермеді' WHERE id = ?").run(vendorId);
              await bot?.telegram.sendMessage(vendor.telegram_id, "Сіз 1 минут бойы жауап бермедіңіз. Статус 'Бос емес' күйіне ауыстырылды. Жаңарту үшін /notify жазыңыз.");
          }
      }, 60000);
      
      res.json({ success: true });
    } catch (e) {
      res.status(500).json({ error: 'Хабарлама жіберу мүмкін болмады' });
    }
  } else {
    res.status(500).json({ error: 'Бот бапталмаған' });
  }
});

async function startServer() {
  const PORT = 3000;
  console.log('Starting server...');

  // API Routes
  console.log('API routes initialized');
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', uptime: process.uptime() });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    console.log('Initializing Vite middleware...');
    try {
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: "spa",
      });
      app.use(vite.middlewares);
      console.log('Vite middleware added');
    } catch (e) {
      console.error('Failed to initialize Vite server:', e);
    }
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Initialize bot inside startServer to ensure sequential setup
  if (botToken) {
    console.log('Launching Telegram bot...');
    bot = new Telegraf(botToken);

    bot.start((ctx) => {
      ctx.reply('Сәлем! Жұмысты бастау үшін сатушы паролін енгізіңіз.');
    });

    // ... setup bot handlers (keeping existing logic)
    setupBotHandlers(bot);

    bot.launch().then(() => {
      console.log('Telegram bot launched successfully');
    }).catch(err => {
      console.error('Failed to launch Telegram bot:', err);
    });
  } else {
    console.warn('TELEGRAM_BOT_TOKEN is missing. Bot will not be available.');
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

function setupBotHandlers(bot: Telegraf<Context>) {
  bot.on('text', async (ctx) => {
    const text = (ctx.message as any).text.trim();
    const userId = ctx.from.id;

    // Check if user is already a vendor
    const vendor = db.prepare('SELECT * FROM vendors WHERE telegram_id = ?').get(userId) as any;

    if (vendor) {
      if (text === '/notify') {
        db.prepare("UPDATE vendors SET status = 'online', status_message = NULL WHERE telegram_id = ?").run(userId);
        ctx.reply('Сіз енді хабарламалар ала аласыз.');
        return;
      }
      
      if (vendor.status === 'busy_pending_reason') {
        db.prepare("UPDATE vendors SET status = 'busy', status_message = ? WHERE telegram_id = ?").run(text, userId);
        ctx.reply(`Статус сақталды: "${text}"`);
        return;
      }
      
      ctx.reply('Кешіріңіз, мен сізді түсінбедім. /notify командасын қолданыңыз немесе батырмаларды басыңыз.');
    } else {
      // Try to link password
      const linkCandidate = db.prepare('SELECT * FROM vendors WHERE bot_password = ?').get(text) as any;
      if (linkCandidate) {
        db.prepare('UPDATE vendors SET telegram_id = ? WHERE id = ?').run(userId, linkCandidate.id);
        ctx.reply(`Қош келдіңіз, ${linkCandidate.name}! Сіз сәтті тіркелдіңіз.`);
      } else {
        ctx.reply('Қате пароль. Қайталап көріңіз.');
      }
    }
  });

  bot.action('stop_spam', (ctx) => {
    ctx.answerCbQuery();
    ctx.editMessageText('Хабарлама тоқтатылды.');
  });

  bot.action('i_am_coming', (ctx) => {
    const userId = ctx.from.id;
    db.prepare("UPDATE vendors SET status = 'coming', status_message = NULL, last_call_time = ? WHERE telegram_id = ?")
      .run(Date.now(), userId);
    ctx.answerCbQuery();
    ctx.reply('Клиентке бара жатырсыз. 1 минуттан соң статус жаңарады.');
    
    setTimeout(() => {
        const currentVendor = db.prepare('SELECT status FROM vendors WHERE telegram_id = ?').get(userId) as any;
        if (currentVendor?.status === 'coming') {
            db.prepare("UPDATE vendors SET status = 'online' WHERE telegram_id = ?").run(userId);
        }
    }, 60000);
  });

  bot.action('i_am_busy', (ctx) => {
    const userId = ctx.from.id;
    db.prepare("UPDATE vendors SET status = 'busy_pending_reason' WHERE telegram_id = ?").run(userId);
    ctx.answerCbQuery();
    ctx.reply('Неге бос емес екеніңізді жазыңыз:');
  });

  bot.action('dnd_toggle', (ctx) => {
    const userId = ctx.from.id;
    const vendor = db.prepare('SELECT status FROM vendors WHERE telegram_id = ?').get(userId) as any;
    
    if (!vendor) {
      return ctx.answerCbQuery('Сіз тіркелмегенсіз.');
    }

    const newStatus = vendor.status === 'dnd' ? 'online' : 'dnd';
    db.prepare("UPDATE vendors SET status = ? WHERE telegram_id = ?").run(newStatus, userId);
    ctx.answerCbQuery();
    ctx.reply(newStatus === 'dnd' ? 'Мазаламау режимі қосылды.' : 'Мазаламау режимі өшірілді.');
  });
}

startServer();
