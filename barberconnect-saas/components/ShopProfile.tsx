import React, { useEffect, useState, useRef } from 'react';
import { User, Barbershop } from '../types';
import { api } from '../services/mockService';
import { Button } from './Button';
import { Icons } from '../constants';
import { Toast } from './Toast';

interface ShopProfileProps {
  user: User;
}

const isVideo = (url: string) => url.startsWith('data:video') || url.endsWith('.mp4');

export const ShopProfile: React.FC<ShopProfileProps> = ({ user }) => {
  const [shop, setShop] = useState<Barbershop | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Edit State
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<string[]>([]);

  useEffect(() => {
    if (user.barbershopId) {
      api.getShopById(user.barbershopId).then(data => {
        if (data) {
          setShop(data);
          setName(data.name);
          setAddress(data.address);
          setDescription(data.description || '');
          setImages(data.images || []);
        }
        setLoading(false);
      });
    }
  }, [user.barbershopId]);

  const handleSave = async () => {
    if (!shop) return;
    setSaving(true);
    
    const updatedShop: Barbershop = {
        ...shop,
        name,
        address,
        description,
        images
    };

    const success = await api.updateShop(updatedShop);
    if (success) {
        setToast({ message: 'Perfil atualizado com sucesso!', type: 'success' });
        setShop(updatedShop);
    } else {
        setToast({ message: 'Erro ao atualizar perfil.', type: 'error' });
    }
    setSaving(false);
  };

  const copyBookingLink = () => {
      const link = `${window.location.origin}/book/${shop?.id}`;
      navigator.clipboard.writeText(link);
      setToast({ message: 'Link copiado para a área de transferência!', type: 'success' });
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
       const file = e.target.files[0];
       if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
           const reader = new FileReader();
           reader.onload = (ev) => {
               if(ev.target?.result && images.length < 10) {
                   setImages([...images, ev.target.result as string]);
               }
           }
           reader.readAsDataURL(file);
       } else {
           setToast({ message: 'Apenas imagens ou vídeos são permitidos.', type: 'error' });
       }
    }
  };

  const removeImage = (index: number) => {
      setImages(images.filter((_, i) => i !== index));
  }

  if (loading) return <div className="text-center py-20 animate-pulse text-zinc-500">Carregando perfil...</div>;
  if (!shop) return <div className="text-center py-20 text-red-500">Loja não encontrada.</div>;

  return (
    <div className="max-w-4xl mx-auto animate-fade-in pb-16 space-y-8">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="flex flex-col md:flex-row gap-8">
        {/* LADO ESQUERDO: INFOS E FORM */}
        <div className="flex-1 space-y-6">
            <div className="bg-zinc-800 p-8 rounded-3xl border border-zinc-700 shadow-xl">
                <div className="flex items-center justify-between mb-8 pb-6 border-b border-zinc-700">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-barber-gold/10 rounded-full text-barber-gold">
                            <Icons.MapPin className="w-6 h-6" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-white">Perfil da Unidade</h2>
                            <p className="text-zinc-400 text-sm">Informações visíveis para seus clientes.</p>
                        </div>
                    </div>
                    <button onClick={() => window.open(`${window.location.origin}/#shop-${shop.id}`, '_blank')} className="hidden sm:flex items-center gap-2 text-xs font-bold text-zinc-500 hover:text-barber-gold transition group">
                        Ver Página Pública <Icons.ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </button>
                </div>

                <div className="space-y-6">
                    <div>
                        <label className="block text-[10px] font-bold text-zinc-500 uppercase mb-1 tracking-widest">Nome da Barbearia</label>
                        <input type="text" value={name} onChange={e => setName(e.target.value)} className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white focus:border-barber-gold outline-none transition" />
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold text-zinc-500 uppercase mb-1 tracking-widest">Endereço Completo</label>
                        <input type="text" value={address} onChange={e => setAddress(e.target.value)} className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white focus:border-barber-gold outline-none transition" />
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold text-zinc-500 uppercase mb-1 tracking-widest">Sobre (Bio)</label>
                        <textarea value={description} onChange={e => setDescription(e.target.value)} className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white focus:border-barber-gold outline-none h-32 resize-none transition" placeholder="Conte a história da sua barbearia..." />
                    </div>
                    <Button onClick={handleSave} disabled={saving} fullWidth>{saving ? 'Salvando...' : 'Atualizar Perfil'}</Button>
                </div>
            </div>

            <div className="bg-zinc-800 p-8 rounded-3xl border border-zinc-700 shadow-xl">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold text-white">Galeria de Mídia</h3>
                    <button onClick={() => fileInputRef.current?.click()} className="text-xs text-barber-gold bg-barber-gold/10 px-3 py-1.5 rounded-lg border border-barber-gold/20 hover:bg-barber-gold/20 transition flex items-center gap-2 font-bold uppercase tracking-widest">
                        <Icons.Plus className="w-4 h-4" /> Adicionar
                    </button>
                    <input type="file" ref={fileInputRef} className="hidden" accept="image/*,video/*" onChange={handleFileSelect} />
                </div>
                
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {images.map((img, idx) => (
                        <div key={idx} className="relative aspect-square rounded-xl overflow-hidden group bg-zinc-900 border border-zinc-700">
                            {isVideo(img) ? <video src={img} className="w-full h-full object-cover" muted /> : <img src={img} className="w-full h-full object-cover" alt="Shop" />}
                            {isVideo(img) && <div className="absolute inset-0 flex items-center justify-center pointer-events-none"><div className="bg-black/50 rounded-full p-1"><Icons.Play className="w-4 h-4 text-white" /></div></div>}
                            <button onClick={() => removeImage(idx)} className="absolute inset-0 bg-red-600/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-all"><Icons.Trash className="w-6 h-6" /></button>
                        </div>
                    ))}
                    {images.length === 0 && <div className="col-span-full py-12 text-center text-zinc-600 border-2 border-dashed border-zinc-800 rounded-2xl">Arraste fotos ou vídeos aqui</div>}
                </div>
            </div>
        </div>

        {/* LADO DIREITO: CARDS RÁPIDOS */}
        <div className="md:w-80 space-y-6">
            <div className="bg-zinc-900 border border-barber-gold/30 p-6 rounded-3xl shadow-2xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition"><Icons.Scissor className="w-24 h-24 text-barber-gold" /></div>
                <h3 className="text-barber-gold font-bold uppercase text-[10px] tracking-widest mb-4">Link de Divulgação</h3>
                <p className="text-zinc-400 text-xs mb-6 leading-relaxed">Envie este link para seus clientes agendarem diretamente pelo WhatsApp ou Instagram.</p>
                <div className="bg-zinc-950 p-3 rounded-xl border border-zinc-800 mb-6 truncate text-zinc-500 font-mono text-[10px]">
                    {window.location.origin}/book/{shop?.id}
                </div>
                <Button variant="primary" fullWidth onClick={copyBookingLink} className="flex items-center gap-2">
                    <Icons.CheckDouble className="w-4 h-4" /> Copiar Link
                </Button>
            </div>

            <div className="bg-zinc-800 p-6 rounded-3xl border border-zinc-700">
                <h3 className="text-white font-bold text-sm mb-4">Dicas de Sucesso</h3>
                <ul className="space-y-4">
                    <li className="flex gap-3 text-xs text-zinc-400">
                        <span className="text-barber-gold font-bold">01.</span>
                        Mantenha fotos reais e atualizadas do ambiente.
                    </li>
                    <li className="flex gap-3 text-xs text-zinc-400">
                        <span className="text-barber-gold font-bold">02.</span>
                        Coloque o link de agendamento na sua Bio do Instagram.
                    </li>
                    <li className="flex gap-3 text-xs text-zinc-400">
                        <span className="text-barber-gold font-bold">03.</span>
                        Peça para seus clientes avaliarem no Google.
                    </li>
                </ul>
            </div>
        </div>
      </div>
    </div>
  );
};