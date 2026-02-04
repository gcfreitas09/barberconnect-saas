import React, { useState, useEffect, useRef } from 'react';
import { User, UserRole, Barbershop } from '../types';
import { Icons } from '../constants';
import { api } from '../services/mockService';
import { Button } from './Button';
import { Toast } from './Toast';

interface AuthScreenProps {
  onLogin: (user: User) => void;
}

const isVideo = (url: string) => url.startsWith('data:video') || url.endsWith('.mp4');

export const AuthScreen: React.FC<AuthScreenProps> = ({ onLogin }) => {
  const [role, setRole] = useState<UserRole>(UserRole.CUSTOMER);
  const [viewMode, setViewMode] = useState<'login' | 'register' | 'registerShop' | 'forgot-password'>('login');
  const [forgotStep, setForgotStep] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);
  const [existingShops, setExistingShops] = useState<Barbershop[]>([]);
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null);
  
  // Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [barbershopId, setBarbershopId] = useState('');

  // Forgot Password State
  const [resetCode, setResetCode] = useState('');
  const [inputCode, setInputCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [simulatedEmailContent, setSimulatedEmailContent] = useState('');

  // Shop Registration State
  const [shopName, setShopName] = useState('');
  const [shopAddress, setShopAddress] = useState('');
  const [shopDescription, setShopDescription] = useState('');
  
  const [shopImages, setShopImages] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (viewMode === 'register' && role === UserRole.BARBER) {
      api.getBarbershops().then(setExistingShops);
    }
  }, [viewMode, role]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      processFiles(e.dataTransfer.files);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      processFiles(e.target.files);
    }
  };

  const processFiles = (files: FileList) => {
    const remainingSlots = 10 - shopImages.length;
    if (remainingSlots <= 0) return;
    const filesToProcess = Array.from(files).slice(0, remainingSlots);
    const newImages: string[] = [];
    let processedCount = 0;
    filesToProcess.forEach(file => {
      if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          if (e.target?.result) newImages.push(e.target.result as string);
          processedCount++;
          if (processedCount === filesToProcess.length) setShopImages(prev => [...prev, ...newImages]);
        };
        reader.readAsDataURL(file);
      } else {
        processedCount++;
      }
    });
  };

  const handleRemoveImage = (index: number) => {
    setShopImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSuccessLogin = (user: User) => {
    localStorage.setItem('barber_user', JSON.stringify(user));
    onLogin(user);
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
        if (forgotStep === 1) {
            const result = await api.requestPasswordReset(email);
            setResetCode(result.code);
            setSimulatedEmailContent(result.simulatedEmail);
            setForgotStep(2);
            setToast({ message: "Código de verificação enviado!", type: 'success' });
        } else {
            if (inputCode !== resetCode) {
                setToast({ message: "Código inválido.", type: 'error' });
                setLoading(false);
                return;
            }
            const success = await api.resetPassword(email, newPassword);
            if (success) {
                setToast({ message: "Senha redefinida!", type: 'success' });
                setTimeout(() => setViewMode('login'), 2000);
            }
        }
    } catch (error: any) {
        setToast({ message: error.message || "Erro no processamento.", type: 'error' });
    } finally {
        setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (viewMode === 'forgot-password') return handleForgotPassword(e);
    
    setLoading(true);
    try {
      if (viewMode === 'registerShop') {
        if (shopImages.length === 0) {
          setToast({ message: 'Adicione pelo menos uma foto ou vídeo.', type: 'error' });
          setLoading(false);
          return;
        }
        const user = await api.registerShop(shopName, shopAddress, shopImages, shopDescription, name, email, password);
        handleSuccessLogin(user);
      } else if (viewMode === 'login') {
        const user = await api.login(email, password, role);
        if (user) handleSuccessLogin(user);
        else setToast({ message: 'Credenciais inválidas.', type: 'error' });
      } else {
        if (role === UserRole.BARBER && !barbershopId) {
          setToast({ message: 'Selecione sua barbearia.', type: 'error' });
          setLoading(false);
          return;
        }
        const user = await api.register(name, email, password, role, barbershopId || undefined);
        handleSuccessLogin(user);
      }
    } catch (error: any) {
      setToast({ message: error.message || 'Ocorreu um erro.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (mode: 'login' | 'register' | 'registerShop' | 'forgot-password') => {
    setViewMode(mode);
    setForgotStep(1);
    setSimulatedEmailContent('');
    setResetCode('');
    setInputCode('');
    if (mode === 'registerShop') setRole(UserRole.SHOP_OWNER);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-zinc-950 text-zinc-100 relative overflow-y-auto">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      
      <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 p-6 sm:p-8 rounded-2xl animate-fade-in my-8 shadow-xl">
        <div className="text-center mb-6 sm:mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-barber-gold/10 text-barber-gold mb-4 border border-barber-gold/20">
            <Icons.Scissor className="w-7 h-7 sm:w-8 sm:h-8" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2 tracking-tight">
            {viewMode === 'registerShop' ? 'Cadastrar Barbearia' : 
             viewMode === 'forgot-password' ? 'Recuperar Senha' : 'BarberConnect'}
          </h1>
          <p className="text-zinc-500 text-sm">
            {viewMode === 'registerShop' ? 'Configure o perfil da sua unidade.' : 
             viewMode === 'forgot-password' ? 'Siga os passos para criar uma nova senha.' :
             'Gerencie cortes ou seja atendido.'}
          </p>
        </div>

        {viewMode === 'login' || viewMode === 'register' ? (
          <div className="grid grid-cols-3 gap-1 p-1 bg-zinc-800 rounded-lg mb-6 border border-zinc-700/50">
            {['customer', 'barber', 'shop_owner'].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r as UserRole)}
                className={`py-2 px-2 rounded-md text-xs sm:text-sm font-medium transition-all capitalize ${
                  role === r ? 'bg-zinc-700 text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {r === 'shop_owner' ? 'Dono' : r === 'barber' ? 'Barbeiro' : 'Cliente'}
              </button>
            ))}
          </div>
        ) : null}

        <form id="auth-form" action="#" method="POST" onSubmit={handleSubmit} className="space-y-4">
          {viewMode === 'forgot-password' ? (
            <>
               {forgotStep === 1 ? (
                 <div>
                    <label htmlFor="reset-email" className="block text-sm font-medium text-zinc-400 mb-1">E-mail Cadastrado</label>
                    <input
                        id="reset-email"
                        type="email"
                        name="email"
                        autoComplete="email"
                        required
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 text-white focus:ring-1 focus:ring-barber-gold focus:border-barber-gold outline-none transition"
                        placeholder="seu@email.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                 </div>
               ) : (
                 <div className="space-y-4">
                    <div className="p-4 bg-zinc-950 rounded-lg border border-barber-gold/20 text-xs text-zinc-400 leading-relaxed italic animate-fade-in mb-4">
                        <p className="text-barber-gold font-bold mb-2">Simulação de E-mail:</p>
                        <div className="whitespace-pre-wrap">{simulatedEmailContent}</div>
                    </div>
                    <div>
                        <label htmlFor="verification-code" className="block text-sm font-medium text-zinc-400 mb-1">Código</label>
                        <input
                            id="verification-code"
                            type="text"
                            required
                            maxLength={6}
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 text-white focus:ring-1 focus:ring-barber-gold focus:border-barber-gold outline-none transition tracking-widest text-center text-xl font-bold"
                            placeholder="000000"
                            value={inputCode}
                            onChange={(e) => setInputCode(e.target.value)}
                        />
                    </div>
                    <div>
                        <label htmlFor="new-password" className="block text-sm font-medium text-zinc-400 mb-1">Nova Senha</label>
                        <input
                            id="new-password"
                            type="password"
                            name="new-password"
                            autoComplete="new-password"
                            required
                            minLength={6}
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 text-white focus:ring-1 focus:ring-barber-gold focus:border-barber-gold outline-none transition"
                            placeholder="Mínimo 6 caracteres"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                        />
                    </div>
                 </div>
               )}
            </>
          ) : viewMode === 'registerShop' ? (
            <div className="space-y-3">
              <label className="block text-xs font-bold text-barber-gold uppercase mb-2">Dados da Barbearia</label>
              <input id="shop-name" name="shop-name" type="text" required className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 text-white focus:ring-1 focus:ring-barber-gold outline-none transition" placeholder="Nome da Barbearia" value={shopName} onChange={(e) => setShopName(e.target.value)} />
              <input id="shop-address" name="shop-address" type="text" required className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 text-white focus:ring-1 focus:ring-barber-gold outline-none transition" placeholder="Endereço" value={shopAddress} onChange={(e) => setShopAddress(e.target.value)} />
              <textarea id="shop-desc" name="shop-description" className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 text-white focus:ring-1 focus:ring-barber-gold outline-none transition h-24" placeholder="Descrição" value={shopDescription} onChange={(e) => setShopDescription(e.target.value)} />
              <div className="bg-zinc-950 border border-zinc-800 rounded-lg p-3">
                 <label className="block text-xs text-zinc-400 mb-2">Galeria - {shopImages.length}/10</label>
                 {shopImages.length < 10 && (
                   <div onClick={() => fileInputRef.current?.click()} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop} className={`cursor-pointer border-2 border-dashed rounded-lg p-6 text-center transition ${isDragging ? 'border-barber-gold bg-zinc-900/50' : 'border-zinc-800 bg-zinc-900 hover:bg-zinc-800'}`}>
                      <input type="file" ref={fileInputRef} className="hidden" multiple accept="image/*,video/*" onChange={handleFileSelect} />
                      <Icons.Upload className="w-8 h-8 text-zinc-500 mx-auto mb-2" />
                      <p className="text-xs text-zinc-400">Clique para enviar</p>
                   </div>
                 )}
                 {shopImages.length > 0 && (
                   <div className="grid grid-cols-5 gap-2 mt-3">
                      {shopImages.map((media, idx) => (
                        <div key={idx} className="relative aspect-square bg-zinc-900 rounded overflow-hidden border border-zinc-800 group">
                           {isVideo(media) ? <video src={media} className="w-full h-full object-cover" muted /> : <img src={media} className="w-full h-full object-cover" />}
                           <button type="button" onClick={() => handleRemoveImage(idx)} className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center text-red-500 transition"><Icons.Trash className="w-4 h-4" /></button>
                        </div>
                      ))}
                   </div>
                 )}
              </div>
              <label className="block text-xs font-bold text-barber-gold uppercase mt-4 mb-2">Seus Dados (Dono)</label>
              <input id="owner-name" name="name" autoComplete="name" type="text" required className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 text-white focus:ring-1 focus:ring-barber-gold outline-none transition" placeholder="Seu Nome" value={name} onChange={(e) => setName(e.target.value)} />
              <input id="owner-email" name="email" autoComplete="email" type="email" required className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 text-white focus:ring-1 focus:ring-barber-gold outline-none transition" placeholder="seu@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              <input id="owner-password" name="password" autoComplete="new-password" type="password" required className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 text-white focus:ring-1 focus:ring-barber-gold outline-none transition" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
          ) : (
            <>
              {viewMode === 'register' && (
                <div>
                  <label htmlFor="reg-name" className="block text-sm font-medium text-zinc-400 mb-1">Nome Completo</label>
                  <input id="reg-name" type="text" name="name" autoComplete="name" required className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 text-white focus:ring-1 focus:ring-barber-gold outline-none transition" placeholder="Seu Nome" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
              )}
              <div>
                <label htmlFor="auth-email" className="block text-sm font-medium text-zinc-400 mb-1">Email</label>
                <input id="auth-email" type="email" name="email" autoComplete="email" required className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 text-white focus:ring-1 focus:ring-barber-gold outline-none transition" placeholder="seu@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div>
                <div className="flex justify-between mb-1">
                   <label htmlFor="auth-password" className="block text-sm font-medium text-zinc-400">Senha</label>
                   {viewMode === 'login' && (
                     <button type="button" onClick={() => switchMode('forgot-password')} className="text-xs text-barber-gold hover:underline">Esqueci minha senha?</button>
                   )}
                </div>
                <input 
                  id="auth-password"
                  type="password" 
                  name="password" 
                  autoComplete={viewMode === 'login' ? 'current-password' : 'new-password'}
                  required 
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 text-white focus:ring-1 focus:ring-barber-gold outline-none transition" 
                  placeholder="••••••••" 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)} 
                />
              </div>
              {viewMode === 'register' && role === UserRole.BARBER && (
                <div>
                  <label htmlFor="reg-shop" className="block text-sm font-medium text-zinc-400 mb-1">Barbearia</label>
                  <select id="reg-shop" name="barbershop" required className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 text-white outline-none" value={barbershopId} onChange={(e) => setBarbershopId(e.target.value)}>
                    <option value="">Selecione...</option>
                    {existingShops.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              )}
            </>
          )}

          <div className="pt-2">
             <Button type="submit" fullWidth disabled={loading}>
                {loading ? 'Processando...' : 
                 viewMode === 'forgot-password' ? (forgotStep === 1 ? 'Enviar Código' : 'Redefinir Senha') :
                 viewMode === 'registerShop' ? 'Finalizar Cadastro' : 
                 viewMode === 'login' ? 'Entrar' : 'Criar Conta'}
             </Button>
          </div>
        </form>

        <div className="mt-6 text-center space-y-3">
          {viewMode === 'forgot-password' ? (
              <button onClick={() => switchMode('login')} className="text-zinc-500 hover:text-white text-sm transition">Voltar ao Login</button>
          ) : viewMode === 'registerShop' ? (
              <button onClick={() => switchMode('login')} className="text-zinc-500 hover:text-white text-sm transition">Cancelar e voltar</button>
          ) : (
            <>
              <p className="text-zinc-500 text-sm">
                {viewMode === 'login' ? "Não tem uma conta?" : "Já tem uma conta?"}{" "}
                <button onClick={() => switchMode(viewMode === 'login' ? 'register' : 'login')} className="text-barber-gold hover:underline font-medium">{viewMode === 'login' ? "Cadastre-se" : "Entrar"}</button>
              </p>
              <div className="pt-4 border-t border-zinc-800">
                <button onClick={() => switchMode('registerShop')} className="text-zinc-400 hover:text-white text-sm font-medium flex items-center justify-center w-full gap-2 px-4 py-2 rounded border border-zinc-800 bg-zinc-950"><Icons.MapPin className="w-4 h-4" />Você tem uma barbearia?</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};