import React, { useState, useEffect } from 'react';
import { User, Barbershop, Appointment, ServiceItem } from '../types';
import { Icons, formatBRL } from '../constants';
import { api } from '../services/mockService';
import { Button } from './Button';
import { Toast } from './Toast';

interface CustomerDashboardProps {
  user: User;
  view: 'book' | 'appointments';
  onBookingComplete?: () => void;
}

const isVideo = (url: string) => url.startsWith('data:video') || url.endsWith('.mp4');

const SERVICES_LIST: ServiceItem[] = [
    { name: 'ACABAMENTO CABELO', price: 20.00, category: 'cabelo' },
    { name: 'CORTE', price: 60.00, category: 'cabelo' },
    { name: 'CORTE ERIC', price: 75.00, category: 'cabelo' },
    { name: 'CORTE MÁQUINA', price: 35.00, category: 'cabelo' },
    { name: 'DEGRADE ERIC', price: 50.00, category: 'cabelo' },
    { name: 'DEGRADE MÁQUINA', price: 45.00, category: 'cabelo' },
    { name: 'DESCOLORIR (a partir de)', price: 180.00, category: 'cabelo' },
    { name: 'NUTRIÇÃO / HIDRATAÇÃO', price: 40.00, category: 'cabelo' },
    { name: 'ACABAMENTO BARBA', price: 20.00, category: 'barba' },
    { name: 'BARBA', price: 45.00, category: 'barba' },
    { name: 'BARBA ERIC', price: 55.00, category: 'barba' },
    { name: 'DEPILAÇÃO NARIZ', price: 15.00, category: 'barba' },
    { name: 'DEPILAÇÃO ORELHA', price: 15.00, category: 'barba' },
    { name: 'DEPILAÇÃO SOBRANCELHA', price: 15.00, category: 'sobrancelha' },
    { name: 'SOBRANCELHA NAVALHA', price: 15.00, category: 'sobrancelha' },
    { name: 'CORTE E BARBA', price: 95.00, category: 'combo' },
    { name: 'CORTE E BARBA ERIC', price: 110.00, category: 'combo' },
    { name: 'MÁQUINA E BARBA', price: 70.00, category: 'combo' },
    { name: 'MAQUINA E BARBA ERIC', price: 80.00, category: 'combo' },
];

export const CustomerDashboard: React.FC<CustomerDashboardProps> = ({ user, view, onBookingComplete }) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1); 
  const [shops, setShops] = useState<Barbershop[]>([]);
  const [loadingShops, setLoadingShops] = useState(true);
  const [selectedShop, setSelectedShop] = useState<Barbershop | null>(null);
  const [availableBarbers, setAvailableBarbers] = useState<User[]>([]);
  const [selectedBarber, setSelectedBarber] = useState<User | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<'cabelo' | 'barba' | 'sobrancelha' | 'combo' | null>(null);
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [loadingBarbers, setLoadingBarbers] = useState(false);
  const [myAppointments, setMyAppointments] = useState<Appointment[]>([]);
  const [loadingApps, setLoadingApps] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null);

  useEffect(() => {
    if (view === 'book') {
      reset();
      fetchShops();
    } else {
      fetchMyAppointments();
    }
  }, [view]);

  const fetchShops = async () => {
    setLoadingShops(true);
    const data = await api.getBarbershops();
    setShops(data);
    setLoadingShops(false);
  };

  const fetchMyAppointments = async () => {
    setLoadingApps(true);
    const data = await api.getCustomerAppointments(user.id);
    const sorted = data.sort((a, b) => new Date(`${b.date}T${b.time}`).getTime() - new Date(`${a.date}T${a.time}`).getTime());
    setMyAppointments(sorted);
    setLoadingApps(false);
  }

  const handleShopSelect = async (shop: Barbershop) => {
    setSelectedShop(shop);
    setLoadingBarbers(true);
    try {
      const barbers = await api.getBookingBarbers(shop.id);
      setAvailableBarbers(barbers);
      setStep(2);
    } catch (e) {
      setToast({ message: "Erro ao carregar profissionais.", type: 'error' });
    } finally {
      setLoadingBarbers(false);
    }
  };

  const handleBooking = async () => {
    if (!selectedBarber || !selectedShop || !selectedTime || !selectedService) return;
    setBookingLoading(true);
    try {
      await api.createAppointment({ 
        barberId: selectedBarber.id, 
        barberName: selectedBarber.name, 
        customerId: user.id, 
        customerName: user.name, 
        barbershopId: selectedShop.id, 
        barbershopName: selectedShop.name, 
        date: new Date().toISOString().split('T')[0], 
        time: selectedTime, 
        serviceName: selectedService.name, 
        price: selectedService.price 
      });
      
      setBookingSuccess(true);
      setTimeout(() => { 
        setBookingSuccess(false);
        if (onBookingComplete) onBookingComplete(); 
      }, 2500);
      
    } catch (e: any) {
      setToast({ message: "Erro ao agendar.", type: 'error' });
    } finally {
      setBookingLoading(false);
    }
  };

  const handleCancelClick = (id: string) => {
    if (confirmId === id) {
       processCancel(id);
    } else {
       setConfirmId(id);
       setTimeout(() => setConfirmId(null), 3000); 
    }
  };

  const processCancel = async (aptId: string) => {
    setCancellingId(aptId);
    setConfirmId(null);
    const success = await api.cancelAppointment(aptId);
    if (success) {
      setToast({ message: "Agendamento excluído.", type: 'success' });
      setMyAppointments(prev => prev.filter(a => a.id !== aptId));
    } else {
      setToast({ message: "Erro ao excluir agendamento.", type: 'error' });
    }
    setCancellingId(null);
  };

  const reset = () => { 
    setStep(1); 
    setSelectedShop(null); 
    setSelectedBarber(null); 
    setSelectedCategory(null); 
    setSelectedService(null); 
    setSelectedTime(''); 
    setBookingSuccess(false);
  };

  const getStatusLabel = (status: string) => {
    const map: Record<string, string> = { 'pending': 'Pendente', 'confirmed': 'Confirmado', 'completed': 'Concluído', 'cancelled': 'Cancelado' };
    return map[status] || status;
  };

  // TELA DE SUCESSO PROEMINENTE
  if (bookingSuccess) {
    return (
      <div className="fixed inset-0 z-[200] bg-zinc-950 flex flex-col items-center justify-center p-6 animate-fade-in">
        <div className="bg-green-500/10 p-6 rounded-full mb-8 animate-bounce">
          <Icons.CheckCircle className="w-24 h-24 text-green-500" />
        </div>
        <h2 className="text-4xl font-bold text-white mb-2 text-center">Agendamento Realizado!</h2>
        <p className="text-zinc-400 text-lg mb-8 text-center max-w-md">Seu horário foi reservado com sucesso. Redirecionando para seus agendamentos...</p>
        
        <div className="w-full max-w-sm bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-3 shadow-2xl">
           <div className="flex justify-between border-b border-zinc-800 pb-2">
              <span className="text-zinc-500 text-sm">Barbearia:</span>
              <span className="text-white font-bold">{selectedShop?.name}</span>
           </div>
           <div className="flex justify-between border-b border-zinc-800 pb-2">
              <span className="text-zinc-500 text-sm">Serviço:</span>
              <span className="text-white font-bold">{selectedService?.name}</span>
           </div>
           <div className="flex justify-between">
              <span className="text-zinc-500 text-sm">Horário:</span>
              <span className="text-barber-gold font-bold">{selectedTime} hoje</span>
           </div>
        </div>
      </div>
    );
  }

  if (view === 'appointments') {
    return (
      <div className="max-w-4xl mx-auto animate-fade-in pb-10">
        {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
        <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <Icons.Calendar className="w-6 h-6 text-barber-gold" /> Meus Agendamentos
            </h2>
            <button onClick={fetchMyAppointments} disabled={loadingApps} className="p-2 bg-zinc-800 rounded-lg hover:bg-zinc-700 text-zinc-400 hover:text-white transition">
                <Icons.RefreshCw className={`w-5 h-5 ${loadingApps ? 'animate-spin' : ''}`} />
            </button>
        </div>
        {loadingApps ? (
           <div className="text-center py-10 text-zinc-500">Carregando agendamentos...</div>
        ) : myAppointments.length === 0 ? (
           <div className="text-center py-12 bg-zinc-800 rounded-xl border border-zinc-700 border-dashed">
             <p className="text-zinc-400 mb-4">Você ainda não tem agendamentos ativos.</p>
             <Button onClick={() => setStep(1)}>Agendar Agora</Button>
           </div>
        ) : (
          <div className="space-y-4">
             {myAppointments.map(apt => (
               <div key={apt.id} className="bg-zinc-800 p-5 rounded-xl border border-zinc-700 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex gap-4">
                    <div className="bg-zinc-700 p-3 rounded-lg text-barber-gold h-fit">
                      <Icons.Scissor className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="font-bold text-white text-lg">{apt.barbershopName}</h4>
                      <p className="text-zinc-400 text-sm">Profissional: <span className="text-white">{apt.barberName}</span></p>
                      {apt.serviceName && (
                          <div className="mt-1 inline-flex items-center gap-2">
                            <span className="px-2 py-0.5 bg-zinc-900 text-zinc-300 text-xs rounded border border-zinc-600">{apt.serviceName}</span>
                            {apt.price && <span className="text-barber-gold font-bold text-xs">{formatBRL(apt.price)}</span>}
                          </div>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6 w-full md:w-auto pt-4 md:pt-0 border-t md:border-t-0 border-zinc-700">
                    <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-start">
                       <div className="text-right">
                          <p className="text-white font-medium">{apt.date}</p>
                          <p className="text-barber-gold font-bold">{apt.time}</p>
                       </div>
                       <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                           apt.status === 'confirmed' ? 'bg-green-900/30 text-green-400' : 
                           apt.status === 'cancelled' ? 'bg-red-900/30 text-red-400' :
                           'bg-zinc-700 text-zinc-400'
                         }`}>
                           {getStatusLabel(apt.status)}
                       </span>
                    </div>
                    {(apt.status === 'pending' || apt.status === 'confirmed') && (
                      <button 
                        onClick={() => handleCancelClick(apt.id)}
                        disabled={cancellingId === apt.id}
                        className={`w-full sm:w-auto px-4 py-2 rounded-lg border text-sm transition font-bold flex items-center justify-center gap-2 min-w-[120px] ${
                          confirmId === apt.id 
                          ? 'bg-red-600 border-red-500 text-white animate-pulse' 
                          : 'border-red-900/50 text-red-500 hover:bg-red-900/20'
                        }`}
                      >
                        {cancellingId === apt.id ? "..." : (confirmId === apt.id ? "Confirmar?" : <><Icons.Trash className="w-4 h-4" /> Excluir</>)}
                      </button>
                    )}
                  </div>
               </div>
             ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto pb-10">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <div className="mb-8 flex items-center gap-2 text-sm text-zinc-500 flex-wrap">
        <span className={step >= 1 ? "text-barber-gold font-medium" : ""}>Barbearia</span>
        <Icons.ChevronRight className="w-4 h-4" />
        <span className={step >= 2 ? "text-barber-gold font-medium" : ""}>Profissional</span>
        <Icons.ChevronRight className="w-4 h-4" />
        <span className={step >= 3 ? "text-barber-gold font-medium" : ""}>Serviço</span>
        <Icons.ChevronRight className="w-4 h-4" />
        <span className={step >= 4 ? "text-barber-gold font-medium" : ""}>Confirmar</span>
      </div>
      {step === 1 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {shops.map((shop) => (
            <div key={shop.id} onClick={() => handleShopSelect(shop)} className="group cursor-pointer bg-zinc-800 rounded-2xl overflow-hidden border border-zinc-700 hover:border-barber-gold transition-all duration-300 flex flex-col">
              <div className="h-48 overflow-hidden relative bg-zinc-700">
                {shop.images && shop.images.length > 0 ? (isVideo(shop.images[0]) ? <video src={shop.images[0]} className="w-full h-full object-cover" muted /> : <img src={shop.images[0]} className="w-full h-full object-cover" />) : <div className="w-full h-full flex items-center justify-center text-zinc-500"><Icons.Scissor className="w-12 h-12" /></div>}
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <h3 className="text-xl font-bold text-white mb-1">{shop.name}</h3>
                <p className="text-zinc-400 text-sm flex items-center gap-1 mb-2"><Icons.MapPin className="w-4 h-4" />{shop.address}</p>
                <div className="mt-auto flex items-center justify-between pt-4 border-t border-zinc-700/50">
                  <span className="text-barber-gold text-sm font-medium flex items-center gap-1">Agendar <Icons.ChevronRight className="w-4 h-4" /></span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {step === 2 && selectedShop && (
        <div className="animate-fade-in space-y-8">
          <button onClick={() => setStep(1)} className="text-sm text-zinc-400 hover:text-white flex items-center gap-1"><Icons.ChevronRight className="w-4 h-4 rotate-180" /> Voltar</button>
          <div className="bg-zinc-800 p-6 rounded-2xl border border-zinc-700">
             <h1 className="text-3xl font-bold text-white mb-2">{selectedShop.name}</h1>
             <p className="text-zinc-400 flex items-center gap-1 mb-4"><Icons.MapPin className="w-4 h-4 text-barber-gold" /> {selectedShop.address}</p>
             {loadingBarbers ? (
                <div className="text-center py-10 text-zinc-500">Buscando barbeiros...</div>
             ) : (
               <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
                  {availableBarbers.map(barber => (
                      <div key={barber.id} onClick={() => { setSelectedBarber(barber); setStep(3); }} className="bg-zinc-900 p-4 rounded-xl border border-zinc-700 hover:border-barber-gold cursor-pointer transition flex items-center gap-3">
                          <div className="w-10 h-10 bg-zinc-800 rounded-full flex items-center justify-center text-zinc-400"><Icons.User className="w-6 h-6" /></div>
                          <h4 className="text-white font-bold">{barber.name}</h4>
                      </div>
                  ))}
                  {availableBarbers.length === 0 && <p className="text-zinc-500 col-span-full">Nenhum barbeiro disponível no momento.</p>}
               </div>
             )}
          </div>
        </div>
      )}
      {step === 3 && selectedBarber && (
        <div className="animate-fade-in space-y-6">
           <button onClick={() => setStep(2)} className="text-sm text-zinc-400 hover:text-white flex items-center gap-1"><Icons.ChevronRight className="w-4 h-4 rotate-180" /> Voltar</button>
           <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {['cabelo', 'barba', 'sobrancelha', 'combo'].map((cat) => (
                <button key={cat} onClick={() => setSelectedCategory(cat as any)} className={`p-4 rounded-xl border transition-all ${selectedCategory === cat ? 'bg-zinc-800 border-barber-gold text-barber-gold' : 'bg-zinc-800/50 border-zinc-700 text-zinc-400 hover:text-white'}`}>{cat.toUpperCase()}</button>
              ))}
           </div>
           {selectedCategory && (
             <div className="bg-zinc-800 rounded-xl border border-zinc-700 divide-y divide-zinc-700">
                {SERVICES_LIST.filter(s => s.category === selectedCategory).map((s, i) => (
                  <div key={i} onClick={() => { setSelectedService(s); setStep(4); }} className="p-4 flex justify-between cursor-pointer hover:bg-zinc-700/30">
                    <span className="text-white">{s.name}</span>
                    <span className="text-barber-gold font-bold">{formatBRL(s.price)}</span>
                  </div>
                ))}
             </div>
           )}
        </div>
      )}
      {step === 4 && selectedService && (
        <div className="animate-fade-in max-w-xl mx-auto bg-zinc-800 p-8 rounded-2xl border border-zinc-700">
           <h2 className="text-2xl font-bold text-white mb-6">Escolha o Horário</h2>
           <div className="grid grid-cols-4 gap-2 mb-8">
              {['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00', '17:00'].map(t => (
                <button key={t} onClick={() => setSelectedTime(t)} className={`p-2 rounded border text-sm ${selectedTime === t ? 'bg-barber-gold text-black border-barber-gold' : 'bg-zinc-900 text-zinc-400 border-zinc-700'}`}>{t}</button>
              ))}
           </div>
           <Button fullWidth onClick={handleBooking} disabled={!selectedTime || bookingLoading}>{bookingLoading ? '...' : 'Confirmar Agendamento'}</Button>
        </div>
      )}
    </div>
  );
};