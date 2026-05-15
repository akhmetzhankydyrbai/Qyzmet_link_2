/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useScroll, useTransform } from 'motion/react';
import { 
  User, 
  MapPin, 
  Tag, 
  PhoneCall, 
  CheckCircle, 
  XCircle, 
  Clock, 
  HelpCircle, 
  Settings, 
  Plus, 
  Trash2, 
  LogOut,
  ChevronUp,
  AlertCircle,
  Pencil
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface Product {
  name: string;
  price: string;
}

interface Vendor {
  id: number;
  name: string;
  table_number: string;
  image_url?: string;
  status: 'online' | 'coming' | 'busy' | 'dnd' | 'busy_pending_reason';
  status_message?: string;
  last_call_time: number;
  bot_password?: string;
  products: Product[];
}

export default function App() {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  // Keyboard shortcut for PC: Ctrl + Alt + Shift for 3 seconds
  const keyTimerRef = useRef<NodeJS.Timeout | null>(null);
  const keysPressed = useRef<Set<string>>(new Set());

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysPressed.current.add(e.key);
      const isRequiredPressed = 
        keysPressed.current.has('Control') && 
        keysPressed.current.has('Alt') && 
        keysPressed.current.has('Shift');

      if (isRequiredPressed && !keyTimerRef.current) {
        keyTimerRef.current = setTimeout(() => {
          setShowAdminLogin(true);
        }, 3000);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.current.delete(e.key);
      if (keyTimerRef.current) {
        clearTimeout(keyTimerRef.current);
        keyTimerRef.current = null;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // For secret pull-up gesture
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll({ container: containerRef });
  const pullUpOpacity = useTransform(scrollY, [0, -150], [0, 1]);
  const pullUpScale = useTransform(scrollY, [0, -150], [0.8, 1.2]);

  const fetchVendors = async () => {
    try {
      const res = await fetch('/api/vendors');
      const data = await res.json();
      setVendors(data);
      setLoading(false);
    } catch (err) {
      setError('Мәліметтерді алу мүмкін болмады');
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVendors();
    const interval = setInterval(fetchVendors, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleCallVendor = async (vendorId: number) => {
    try {
      const res = await fetch('/api/call-vendor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vendorId }),
      });
      const data = await res.json();
      if (!data.success) {
        alert(data.message || 'Қате орын алды');
      } else {
        alert('Сатушыға хабарлама жіберілді');
        fetchVendors();
      }
    } catch (err) {
      alert('Сервермен байланыс жоқ');
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: adminPassword }),
      });
      const data = await res.json();
      if (data.success) {
        setIsAdmin(true);
        setShowAdminLogin(false);
      } else {
        alert('Қате пароль');
      }
    } catch (err) {
      alert('Қате орын алды');
    }
  };

  if (isAdmin) {
    return <AdminPanel onLogout={() => setIsAdmin(false)} />;
  }

  return (
    <div className="min-h-screen mesh-bg text-white font-sans selection:bg-blue-500/30">
      {/* Secret Admin Trigger Area */}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 pointer-events-none">
          <motion.button
            style={{ opacity: pullUpOpacity, scale: pullUpScale }}
            onClick={() => setShowAdminLogin(true)}
            className="p-3 bg-white/10 backdrop-blur-xl rounded-full shadow-lg border border-white/20 pointer-events-auto text-white hover:bg-white/20 transition-colors"
          >
            <HelpCircle size={32} />
          </motion.button>
      </div>

      {/* Hidden Admin Trigger Button (Bottom Right) */}
      <button 
        onClick={() => setShowAdminLogin(true)}
        className="fixed bottom-2 right-2 w-4 h-4 opacity-0 hover:opacity-10 transition-opacity bg-white/20 rounded-full z-50 cursor-default"
        aria-hidden="true"
      />

      <div 
        ref={containerRef}
        className="h-screen overflow-y-auto px-6 pt-16 pb-24 scroll-smooth"
      >
        <header className="mb-12 text-center">
            <motion.div 
               initial={{ opacity: 0, y: 20 }}
               animate={{ opacity: 1, y: 0 }}
               className="inline-block px-5 py-2 mb-4 rounded-full bg-white/5 backdrop-blur-2xl text-blue-400 font-bold text-[9px] tracking-[0.3em] uppercase border border-white/10 shadow-2xl"
            >
                QYZMET LINK
            </motion.div>
            <motion.h1 
               initial={{ opacity: 0, y: 20 }}
               animate={{ opacity: 1, y: 0 }}
               transition={{ delay: 0.1 }}
               className="text-4xl font-extrabold tracking-tight mb-4 text-transparent bg-clip-text bg-gradient-to-br from-white via-white to-white/40"
            >
                Сіздің <span className="text-blue-400">Ыңғайлылығыңыз</span>
            </motion.h1>
            <motion.p 
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               transition={{ delay: 0.2 }}
               className="text-white/60 max-w-xs mx-auto leading-relaxed text-sm"
            >
               Төмендегі тізімнен сатушыны таңдап, оны өзіңізге шақыра аласыз.
            </motion.p>
        </header>

        {loading ? (
          <div className="flex justify-center items-center h-48">
             <div className="w-8 h-8 border-4 border-blue-500/50 border-t-white rounded-full animate-spin"></div>
          </div>
        ) : error ? (
           <div className="p-6 glass-panel text-rose-400 rounded-3xl flex items-center gap-3 border-rose-500/20">
              <AlertCircle size={20} />
              <p>{error}</p>
           </div>
        ) : (
          <div className="grid gap-6">
            {vendors.map((vendor, i) => (
              <motion.div
                key={vendor.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
                className="group"
              >
                  <div className=" glass-panel p-6 rounded-[2.5rem] hover:glass-panel-light transition-all duration-500 overflow-hidden group">
                    {vendor.image_url && (
                        <div 
                            className="relative h-48 -mx-6 -mt-6 mb-6 overflow-hidden cursor-zoom-in"
                            onClick={() => setSelectedImage(vendor.image_url || null)}
                        >
                            <motion.img 
                                initial={{ scale: 1.1 }}
                                animate={{ scale: 1 }}
                                whileHover={{ scale: 1.05 }}
                                transition={{ duration: 0.8 }}
                                src={vendor.image_url} 
                                alt={vendor.item}
                                className="w-full h-full object-cover"
                                referrerPolicy="no-referrer"
                            />
                            <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/60 to-transparent pointer-events-none"></div>
                        </div>
                    )}
                    <div className="flex justify-between items-start mb-6">
                        <div className="flex items-center gap-4">
                            <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center text-white overflow-hidden ring-1 ring-white/20 shadow-inner shrink-0 cursor-pointer hover:bg-white/20 transition-colors">
                                <User size={28} />
                            </div>
                            <div>
                                <h3 className="font-bold text-lg text-white/90 leading-none mb-1.5">{vendor.name}</h3>
                                <div className="flex items-center gap-1.5 text-white/40 text-xs">
                                    <MapPin size={12} />
                                    <span>#{vendor.table_number} үстел</span>
                                </div>
                            </div>
                        </div>
                        <StatusBadge status={vendor.status} message={vendor.status_message} />
                    </div>

                    <div className="space-y-3 mb-8">
                        {vendor.products.map((p, idx) => (
                            <div key={idx} className="grid grid-cols-2 gap-4">
                                <div className="p-3 bg-white/5 rounded-2xl border border-white/5">
                                    <div className="flex items-center gap-2 text-white/20 text-[10px] uppercase font-bold tracking-wider mb-1">
                                        <Tag size={10} /> Тауар
                                    </div>
                                    <div className="font-medium text-xs truncate text-white/80">{p.name}</div>
                                </div>
                                <div className="p-3 bg-white/5 rounded-2xl border border-white/5">
                                    <div className="flex items-center gap-2 text-white/20 text-[10px] uppercase font-bold tracking-wider mb-1">
                                        <Clock size={10} /> Бағасы
                                    </div>
                                    <div className="font-medium text-xs text-white/80">{p.price} ₸</div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <button
                        onClick={() => handleCallVendor(vendor.id)}
                        disabled={vendor.status === 'dnd' || vendor.status === 'busy' || vendor.status === 'coming'}
                        className={cn(
                            "w-full py-5 rounded-3xl flex flex-col items-center justify-center gap-1 font-bold transition-all active:scale-[0.98] border shadow-xl",
                            vendor.status === 'online' 
                                ? "bg-white/10 backdrop-blur-md border-white/30 text-white hover:bg-white/20 shadow-blue-500/10" 
                                : "bg-white/5 border-white/5 text-white/20 cursor-not-allowed"
                        )}
                    >
                        <span className="text-[10px] uppercase font-normal tracking-widest opacity-60 mb-1">Шақыру</span>
                        <div className="flex items-center gap-2">
                             {vendor.status === 'coming' ? (
                                <>
                                    <Clock size={20} className="animate-pulse" />
                                    <span>Келе жатырмыз...</span>
                                </>
                            ) : (
                                <>
                                    <PhoneCall size={18} />
                                    <span>САТУШЫНЫ ШАҚЫРУ</span>
                                </>
                            )}
                        </div>
                    </button>
                  </div>
              </motion.div>
            ))}
            
            {vendors.length === 0 && (
                <div className="text-center py-24 text-white/20 italic text-sm">
                    <p>Әзірге ешкім жоқ...</p>
                </div>
            )}
          </div>
        )}
      </div>

      {/* Admin Login Modal */}
      <AnimatePresence>
        {showAdminLogin && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/60 backdrop-blur-md"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="w-full max-w-sm glass-panel-light rounded-[2.5rem] p-10 border-white/30"
            >
               <h2 className="text-2xl font-bold mb-8 flex items-center gap-3 text-white">
                  <Settings className="text-blue-400" />
                  Басқару
               </h2>
               <form onSubmit={handleAdminLogin}>
                  <div className="mb-8">
                    <label className="block text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mb-3">Админ паролі</label>
                    <input 
                      type="password" 
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      className="w-full px-6 py-5 bg-white/5 border border-white/10 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all text-white placeholder:text-white/20 shadow-inner"
                      placeholder="Құпия сөз..."
                      autoFocus
                    />
                  </div>
                  <div className="flex gap-3">
                    <button 
                       type="button"
                       onClick={() => setShowAdminLogin(false)}
                       className="flex-1 py-5 font-bold text-white/40 bg-white/5 rounded-2xl hover:bg-white/10 transition-colors border border-white/5"
                    >
                        Жабу
                    </button>
                    <button 
                       type="submit"
                       className="flex-1 py-5 font-bold text-white bg-blue-500/80 rounded-2xl hover:bg-blue-500 shadow-lg shadow-blue-500/20 transition-all border border-blue-400/50"
                    >
                        Кіру
                    </button>
                  </div>
               </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fullscreen Image Preview */}
      <AnimatePresence>
        {selectedImage && (
            <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setSelectedImage(null)}
                className="fixed inset-0 z-[200] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4 cursor-zoom-out"
            >
                <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    transition={{ type: "spring", damping: 25, stiffness: 300 }}
                    className="relative max-w-full max-h-full"
                    onClick={(e) => e.stopPropagation()}
                >
                    <img 
                        src={selectedImage} 
                        className="max-w-full max-h-[90vh] rounded-2xl shadow-2xl ring-1 ring-white/10 object-contain"
                        alt="Full preview"
                        referrerPolicy="no-referrer"
                    />
                    <button 
                        onClick={() => setSelectedImage(null)}
                        className="absolute -top-4 -right-4 w-12 h-12 bg-white/10 backdrop-blur-md rounded-full flex items-center justify-center text-white border border-white/20 hover:bg-white/20 transition-all hover:scale-110 active:scale-90"
                    >
                        <Trash2 size={24} className="rotate-45" />
                    </button>
                </motion.div>
            </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StatusBadge({ status, message }: { status: Vendor['status'], message?: string }) {
    const config = {
        online: { icon: CheckCircle, text: 'Online', color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 status-glow' },
        coming: { icon: Clock, text: 'Жолда', color: 'bg-blue-500/10 text-blue-400 border-blue-500/20' },
        busy: { icon: AlertCircle, text: message || 'Бос емес', color: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
        dnd: { icon: XCircle, text: 'Мазалама', color: 'bg-rose-500/10 text-rose-400 border-rose-500/20' },
        busy_pending_reason: { icon: AlertCircle, text: 'Бос емес', color: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
    };

    const { icon: Icon, text, color } = config[status] || config.busy;

    return (
        <div className={cn("flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold border", color)}>
            <div className={cn("w-1.5 h-1.5 rounded-full", status === 'online' ? "bg-emerald-400 animate-pulse" : "bg-current")}></div>
            <span className="uppercase tracking-wider">{text}</span>
        </div>
    );
}

function AdminPanel({ onLogout }: { onLogout: () => void }) {
    const [vendors, setVendors] = useState<Vendor[]>([]);
    const [isAdding, setIsAdding] = useState(false);
    const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
    const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
    const [newVendor, setNewVendor] = useState({ 
        name: '', 
        table_number: '', 
        bot_password: '', 
        image_url: '',
        products: [{ name: '', price: '' }]
    });
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const [uploading, setUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const fetchAllVendors = async () => {
        const res = await fetch('/api/admin/vendors');
        const data = await res.json();
        setVendors(data);
    };

    useEffect(() => {
        fetchAllVendors();
    }, []);

    const handleAddProduct = () => {
        if (editingVendor) {
            setEditingVendor(prev => prev ? ({ ...prev, products: [...prev.products, { name: '', price: '' }] }) : null);
        } else {
            setNewVendor(prev => ({ ...prev, products: [...prev.products, { name: '', price: '' }] }));
        }
    };

    const handleRemoveProduct = (idx: number) => {
        if (editingVendor) {
            setEditingVendor(prev => prev ? ({ ...prev, products: prev.products.filter((_, i) => i !== idx) }) : null);
        } else {
            setNewVendor(prev => ({ ...prev, products: prev.products.filter((_, i) => i !== idx) }));
        }
    };

    const updateProduct = (idx: number, field: keyof Product, val: string) => {
        if (editingVendor) {
            const products = [...editingVendor.products];
            products[idx] = { ...products[idx], [field]: val };
            setEditingVendor({ ...editingVendor, products });
        } else {
            const products = [...newVendor.products];
            products[idx] = { ...products[idx], [field]: val };
            setNewVendor({ ...newVendor, products });
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploading(true);
        const formData = new FormData();
        formData.append('image', file);

        try {
            const res = await fetch('/api/admin/upload', {
                method: 'POST',
                body: formData,
            });
            const data = await res.json();
            if (data.imageUrl) {
                if (editingVendor) {
                    setEditingVendor(prev => prev ? ({ ...prev, image_url: data.imageUrl }) : null);
                } else {
                    setNewVendor(prev => ({ ...prev, image_url: data.imageUrl }));
                }
            } else {
                alert(data.error || 'Жүктеу қатесі');
            }
        } catch (err) {
            alert('Сервермен байланыс жоқ');
        } finally {
            setUploading(false);
        }
    };

    const handleAdd = async (e: React.FormEvent) => {
        e.preventDefault();
        const res = await fetch('/api/admin/vendors', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newVendor),
        });
        if (res.ok) {
            setIsAdding(false);
            setNewVendor({ name: '', table_number: '', bot_password: '', image_url: '', products: [{ name: '', price: '' }] });
            fetchAllVendors();
        } else {
            const data = await res.json();
            alert(data.error);
        }
    };

    const handleUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingVendor) return;
        const res = await fetch(`/api/admin/vendors/${editingVendor.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(editingVendor),
        });
        if (res.ok) {
            setEditingVendor(null);
            fetchAllVendors();
        } else {
            const data = await res.json();
            alert(data.error);
        }
    };

    const handleDelete = async (id: number) => {
        try {
            const res = await fetch(`/api/admin/vendors/${id}`, { method: 'DELETE' });
            if (res.ok) {
                setConfirmDelete(null);
                fetchAllVendors();
            } else {
                alert('Өшіру мүмкін болмады');
            }
        } catch (err) {
            alert('Сервер қатесі');
        }
    };

    return (
        <div className="min-h-screen mesh-bg p-8 font-sans">
            <div className="max-w-4xl mx-auto">
                <header className="flex justify-between items-center mb-12">
                    <div>
                        <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                             <div className="w-10 h-10 bg-indigo-500 rounded-xl flex items-center justify-center rotate-3 shadow-lg shadow-indigo-500/20">
                                <Settings size={24} />
                             </div>
                             Админ <span className="text-indigo-400 font-light italic">Панелі</span>
                        </h1>
                        <p className="text-white/40 text-sm mt-1">Орталықты басқару жүйесі</p>
                    </div>
                    <button 
                        onClick={onLogout}
                        className="p-4 glass-panel rounded-2xl text-rose-400 hover:bg-rose-500/20 transition-all border-rose-500/20 hover:scale-110 active:scale-95 shadow-xl"
                    >
                        <LogOut size={22} />
                    </button>
                </header>

                <div className="grid gap-6">
                    <div className="grid md:grid-cols-2 gap-6">
                         {vendors.map(v => (
                            <motion.div 
                                layout
                                key={v.id} 
                                className="glass-panel p-6 rounded-3xl border-white/10 flex justify-between items-center group hover:bg-white/10 transition-all"
                            >
                                <div className="flex items-center gap-4">
                                    <div 
                                        className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center text-indigo-400 border border-white/5 overflow-hidden cursor-zoom-in"
                                        onClick={() => v.image_url && setSelectedImage(v.image_url)}
                                    >
                                        {v.image_url ? (
                                            <img src={v.image_url} className="w-full h-full object-cover" alt={v.name} />
                                        ) : (
                                            <User size={24} />
                                        )}
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <h3 className="font-bold text-white/90">{v.name}</h3>
                                            <span className="text-[9px] px-1.5 py-0.5 bg-indigo-500/20 text-indigo-300 rounded uppercase tracking-tighter">ID: {v.id.toString().padStart(3, '0')}</span>
                                        </div>
                                        <p className="text-[11px] text-white/30 uppercase tracking-widest mt-0.5">Үстел: <span className="text-white/60">{v.table_number}</span></p>
                                        <div className="flex flex-wrap gap-1 mt-2">
                                            {v.products?.map((p, i) => (
                                                <span key={i} className="text-[8px] px-1.5 py-0.5 bg-white/5 border border-white/5 rounded text-white/40">
                                                    {p.name}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="text-right hidden sm:block mr-2">
                                        <span className="text-[10px] block text-white/20 uppercase font-bold">Құпия сөз</span>
                                        <span className="font-mono text-xs tracking-widest text-indigo-300">{v.bot_password}</span>
                                    </div>
                                    <button 
                                        onClick={() => setEditingVendor(v)}
                                        className="p-3 text-white/20 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-xl transition-all"
                                    >
                                        <Pencil size={18} />
                                    </button>
                                    <button 
                                        onClick={() => setConfirmDelete(v.id)}
                                        className="p-3 text-white/20 hover:text-rose-500 hover:bg-rose-500/10 rounded-xl transition-all"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            </motion.div>
                        ))}
                    </div>

                    <button 
                        onClick={() => setIsAdding(true)}
                        className="w-full py-10 border-2 border-dashed border-white/10 rounded-[2.5rem] text-white/40 flex flex-col items-center justify-center gap-3 hover:border-indigo-500/50 hover:text-indigo-400 transition-all bg-white/5 hover:bg-white/[0.08]"
                    >
                        <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center border border-white/10 group-hover:bg-indigo-500/20 transition-all">
                            <Plus size={28} />
                        </div>
                        <span className="font-bold tracking-widest uppercase text-xs">Жаңа сатушы қосу</span>
                    </button>
                </div>
            </div>

            {/* Modal for Adding/Editing */}
            <AnimatePresence>
                {(isAdding || editingVendor) && (
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/60 backdrop-blur-md"
                    >
                        <motion.div 
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            exit={{ scale: 0.9, y: 20 }}
                    className="w-full max-w-md glass-panel-light rounded-[3rem] p-10 border-white/20 shadow-3xl overflow-y-auto max-h-[90vh] relative"
                >
                    <button 
                        onClick={() => { setIsAdding(false); setEditingVendor(null); }}
                        className="absolute top-8 right-8 p-2 text-white/20 hover:text-white transition-colors"
                    >
                        <Plus className="rotate-45" size={24} />
                    </button>
                    <h2 className="text-2xl font-bold mb-8 text-white flex items-center gap-3">
                        <Plus className={cn("text-indigo-400", editingVendor && "rotate-45")} />
                        {editingVendor ? 'Өңдеу' : 'Жаңа сатушы'}
                    </h2>
                            <form 
                                onSubmit={editingVendor ? handleUpdate : handleAdd} 
                                className="space-y-6"
                            >
                                <div>
                                    <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2 px-1">Аты-жөні</label>
                                    <input 
                                        required 
                                        value={editingVendor ? editingVendor.name : newVendor.name} 
                                        onChange={e => editingVendor ? setEditingVendor({...editingVendor, name: e.target.value}) : setNewVendor({...newVendor, name: e.target.value})} 
                                        className="w-full p-5 bg-black/20 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-indigo-500/40" 
                                        placeholder="Асхат М." 
                                    />
                                </div>
                                <div className="space-y-4">
                                    <div className="flex justify-between items-center px-1">
                                        <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Тауарлар тізімі</label>
                                        <button 
                                            type="button" 
                                            onClick={handleAddProduct}
                                            className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest hover:text-indigo-300 transition-colors"
                                        >
                                            + Қосу
                                        </button>
                                    </div>
                                    {(editingVendor ? editingVendor.products : newVendor.products).map((product, idx) => (
                                        <div key={idx} className="p-4 bg-black/20 border border-white/5 rounded-2xl relative group/product">
                                            <div className="grid grid-cols-2 gap-3">
                                                <div>
                                                    <label className="block text-[8px] font-bold text-white/20 uppercase tracking-widest mb-1 ml-1">Атауы</label>
                                                    <input 
                                                        required 
                                                        value={product.name} 
                                                        onChange={e => updateProduct(idx, 'name', e.target.value)} 
                                                        className="w-full p-3 bg-white/5 border border-white/5 rounded-xl text-xs text-white outline-none focus:ring-1 focus:ring-indigo-500/40" 
                                                        placeholder="Бурекас" 
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-[8px] font-bold text-white/20 uppercase tracking-widest mb-1 ml-1">Бағасы</label>
                                                    <input 
                                                        required 
                                                        value={product.price} 
                                                        onChange={e => updateProduct(idx, 'price', e.target.value)} 
                                                        className="w-full p-3 bg-white/5 border border-white/5 rounded-xl text-xs text-white outline-none focus:ring-1 focus:ring-indigo-500/40" 
                                                        placeholder="1200" 
                                                    />
                                                </div>
                                            </div>
                                            {(editingVendor ? editingVendor.products : newVendor.products).length > 1 && (
                                                <button 
                                                    type="button"
                                                    onClick={() => handleRemoveProduct(idx)}
                                                    className="absolute -top-2 -right-2 w-6 h-6 bg-rose-500/20 border border-rose-500/30 rounded-full flex items-center justify-center text-rose-400 opacity-0 group-hover/product:opacity-100 transition-opacity"
                                                >
                                                    <Plus className="rotate-45" size={12} />
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2 px-1">Үстел нөмірі</label>
                                    <input 
                                        required 
                                        value={editingVendor ? editingVendor.table_number : newVendor.table_number} 
                                        onChange={e => editingVendor ? setEditingVendor({...editingVendor, table_number: e.target.value}) : setNewVendor({...newVendor, table_number: e.target.value})} 
                                        className="w-full p-5 bg-black/20 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-indigo-500/40" 
                                        placeholder="12" 
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2 px-1">Тауар фотосы</label>
                                    <div className="flex flex-col gap-4">
                                        {(editingVendor ? editingVendor.image_url : newVendor.image_url) ? (
                                            <div className="relative w-full h-40 rounded-2xl overflow-hidden border border-white/10 group">
                                                <img src={editingVendor ? editingVendor.image_url : newVendor.image_url} className="w-full h-full object-cover" alt="Preview" />
                                                <button 
                                                    type="button"
                                                    onClick={() => editingVendor ? setEditingVendor({...editingVendor, image_url: ''}) : setNewVendor(prev => ({ ...prev, image_url: '' }))}
                                                    className="absolute top-2 right-2 p-2 bg-black/60 backdrop-blur-md rounded-full text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        ) : (
                                            <button 
                                                type="button"
                                                onClick={() => fileInputRef.current?.click()}
                                                disabled={uploading}
                                                className="w-full h-40 border-2 border-dashed border-white/10 rounded-2xl flex flex-col items-center justify-center gap-2 hover:border-indigo-500/50 hover:bg-white/5 transition-all"
                                            >
                                                {uploading ? (
                                                    <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                                                ) : (
                                                    <>
                                                        <Plus size={24} className="text-white/20" />
                                                        <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">Фото жүктеу</span>
                                                    </>
                                                )}
                                            </button>
                                        )}
                                        <input 
                                            ref={fileInputRef}
                                            type="file" 
                                            accept="image/*"
                                            onChange={handleFileUpload}
                                            className="hidden"
                                        />
                                        <input 
                                            value={editingVendor ? (editingVendor.image_url || '') : newVendor.image_url} 
                                            onChange={e => editingVendor ? setEditingVendor({...editingVendor, image_url: e.target.value}) : setNewVendor({...newVendor, image_url: e.target.value})} 
                                            className="w-full p-4 bg-black/20 border border-white/10 rounded-xl text-white outline-none focus:ring-2 focus:ring-indigo-500/40 text-[10px] text-white/40" 
                                            placeholder="Немесе URL..." 
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2 px-1">Бот паролі (Секрет)</label>
                                    <input 
                                        required 
                                        value={editingVendor ? editingVendor.bot_password : newVendor.bot_password} 
                                        onChange={e => editingVendor ? setEditingVendor({...editingVendor, bot_password: e.target.value}) : setNewVendor({...newVendor, bot_password: e.target.value})} 
                                        className="w-full p-5 bg-black/20 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-indigo-500/40" 
                                        placeholder="askhat77" 
                                    />
                                </div>
                                <div className="flex gap-4 pt-6">
                                    <button onClick={() => { setIsAdding(false); setEditingVendor(null); }} type="button" className="flex-1 py-5 font-bold bg-white/5 text-white/40 rounded-2xl border border-white/5 hover:bg-white/10 transition-colors">Болдырмау</button>
                                    <button type="submit" className="flex-1 py-5 font-bold bg-indigo-500 text-white rounded-2xl shadow-xl shadow-indigo-500/20 border border-indigo-400/50">
                                        {editingVendor ? 'Сақтау' : 'Қосу'}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Delete Confirmation Modal */}
            <AnimatePresence>
                {confirmDelete !== null && (
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md"
                    >
                        <motion.div 
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            exit={{ scale: 0.9, y: 20 }}
                            className="w-full max-w-sm glass-panel-light rounded-[2.5rem] p-10 border-white/20 text-center"
                        >
                            <div className="w-16 h-16 bg-rose-500/20 rounded-full flex items-center justify-center text-rose-500 mx-auto mb-6 border border-rose-500/30">
                                <Trash2 size={32} />
                            </div>
                            <h3 className="text-xl font-bold text-white mb-2">Өшіруді растайсыз ба?</h3>
                            <p className="text-white/40 text-xs mb-8">Бұл әрекетті қайтару мүмкін емес. Сатушыға өшірілгені туралы хабарлама жіберіледі.</p>
                            <div className="flex gap-3">
                                <button 
                                    onClick={() => setConfirmDelete(null)}
                                    className="flex-1 py-4 font-bold bg-white/5 text-white/40 rounded-2xl border border-white/5 hover:bg-white/10 transition-colors"
                                >
                                    Болдырмау
                                </button>
                                <button 
                                    onClick={() => handleDelete(confirmDelete!)}
                                    className="flex-1 py-4 font-bold bg-rose-500 text-white rounded-2xl shadow-xl shadow-rose-500/20 border border-rose-400/50"
                                >
                                    Өшіру
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Fullscreen Image Preview */}
            <AnimatePresence>
                {selectedImage && (
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setSelectedImage(null)}
                        className="fixed inset-0 z-[200] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4 cursor-zoom-out"
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            transition={{ type: "spring", damping: 25, stiffness: 300 }}
                            className="relative max-w-full max-h-full"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <img 
                                src={selectedImage} 
                                className="max-w-full max-h-[90vh] rounded-2xl shadow-2xl ring-1 ring-white/10 object-contain"
                                alt="Full preview"
                                referrerPolicy="no-referrer"
                            />
                            <button 
                                onClick={() => setSelectedImage(null)}
                                className="absolute -top-4 -right-4 w-12 h-12 bg-white/10 backdrop-blur-md rounded-full flex items-center justify-center text-white border border-white/20 hover:bg-white/20 transition-all hover:scale-110 active:scale-90"
                            >
                                <Plus size={24} className="rotate-45" />
                            </button>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

