import React, { useEffect, useState } from 'react';
import { User, Appointment, UserRole, CalendarEvent } from '../types';
import { api } from '../services/mockService';
import { Icons, formatBRL } from '../constants';
import { Toast } from './Toast';
import { Button } from './Button';

interface BarberDashboardProps {
  user: User;
  view: 'schedule' | 'history' | 'calendar';
}

export const BarberDashboard: React.FC<BarberDashboardProps> = ({ user, view }) => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null);
  const [currentDate, setCurrentDate] = useState(new Date());
  
  // States para Modais
  const [showEventModal, setShowEventModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  
  // State para Criar Evento Manual
  const [selectedDayStr, setSelectedDayStr] = useState<string | null>(null);
  const [displayAmount, setDisplayAmount] = useState('R$ 0,00');
  const [isExpense, setIsExpense] = useState(false);
  const [eventForm, setEventForm] = useState<Omit<CalendarEvent, 'id' | 'userId' | 'barbershopId'>>({
      title: '',
      description: '',
      date: '',
      type: 'payment',
      amount: 0,
      isRecurring: false
  });

  // State para Detalhes do Agendamento
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);

  const isOwner = user.role === UserRole.SHOP_OWNER;
  const isPending = user.role === UserRole.BARBER && !user.isVerified;

  const fetchData = async () => {
    if (isPending || !user.barbershopId) return;
    setLoading(true);
    try {
        const [apts, events] = await Promise.all([
            isOwner ? api.getShopAppointments(user.barbershopId) : api.getBarberAppointments(user.id),
            api.getCalendarEvents(user.barbershopId)
        ]);
        setAppointments(apts || []);
        setCalendarEvents(events || []);
    } catch (e) {
        console.error("Dashboard Fetch Error", e);
    } finally {
        setLoading(false);
    }
  };

  useEffect(() => { 
    fetchData(); 
    window.addEventListener('financial-update', fetchData);
    return () => window.removeEventListener('financial-update', fetchData);
  }, [user.id, user.barbershopId, isPending]);

  // Click no Dia (Criar evento manual) - Apenas Dono
  const handleDayClick = (dateStr: string) => {
      if (!isOwner) return;
      setSelectedDayStr(dateStr);
      setEventForm({ title: '', description: '', date: dateStr, amount: 0, type: 'payment', isRecurring: false });
      setDisplayAmount('R$ 0,00');
      setIsExpense(false);
      setShowEventModal(true);
  };

  // Click no Agendamento (Ver detalhes e confirmar/excluir)
  const handleAppointmentClick = (e: React.MouseEvent, apt: Appointment) => {
      e.stopPropagation(); // Evita abrir o modal de dia
      setSelectedAppointment(apt);
      setShowDetailModal(true);
  };

  const handleMoneyInput = (value: string) => {
      const onlyDigits = value.replace(/\D/g, "");
      const numericValue = Number(onlyDigits) / 100;
      setEventForm(prev => ({...prev, amount: numericValue}));
      setDisplayAmount(formatBRL(numericValue));
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!user.barbershopId) return;

      const finalAmount = isExpense ? -Math.abs(eventForm.amount || 0) : Math.abs(eventForm.amount || 0);

      try {
          const newEvent = await api.createCalendarEvent({
              ...eventForm,
              amount: finalAmount,
              userId: user.id,
              barbershopId: user.barbershopId
          });

          if (newEvent) {
              setToast({ message: "Salvo com sucesso!", type: 'success' });
              setShowEventModal(false);
              window.dispatchEvent(new CustomEvent('financial-update'));
              fetchData();
          }
      } catch (err: any) {
          setToast({ message: "Erro ao salvar dados.", type: 'error' });
      }
  };

  const handleDeleteEvent = async (e: React.MouseEvent, eventId: string) => {
      e.stopPropagation();
      const success = await api.deleteCalendarEvent(eventId);
      if (success) {
          setToast({ message: "Removido.", type: 'success' });
          window.dispatchEvent(new CustomEvent('financial-update'));
          fetchData();
      }
  };

  // Funções do Modal de Agendamento
  const handleConfirmAttendance = async () => {
      if (!selectedAppointment) return;
      try {
          // Confirmar = Status 'completed' (que entra no cálculo financeiro)
          const success = await api.completeAppointment(selectedAppointment.id);
          if (success) {
              setToast({ message: "Presença confirmada! Valor lançado.", type: 'success' });
              setShowDetailModal(false);
              window.dispatchEvent(new CustomEvent('financial-update'));
              fetchData();
          }
      } catch (error) {
          setToast({ message: "Erro ao confirmar.", type: 'error' });
      }
  };

  const handleNoShow = async () => {
      if (!selectedAppointment) return;
      if (window.confirm("O cliente não compareceu? Isso excluirá o agendamento do calendário.")) {
          try {
              const success = await api.cancelAppointment(selectedAppointment.id);
              if (success) {
                  setToast({ message: "Agendamento excluído.", type: 'success' });
                  setShowDetailModal(false);
                  fetchData();
              }
          } catch (error) {
              setToast({ message: "Erro ao excluir.", type: 'error' });
          }
      }
  };

  const renderCalendar = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();
    const days = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(new Date(year, month, i));
    const todayStr = new Date().toISOString().split('T')[0];

    return (
        <div className="max-w-6xl mx-auto pb-10 animate-fade-in">
            <div className="flex flex-col md:flex-row items-center justify-between mb-6 gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                        <Icons.Calendar className="w-6 h-6 text-barber-gold" /> 
                        Agenda da Unidade
                    </h2>
                    <p className="text-xs text-zinc-500 mt-1">Gestão de horários e lançamentos financeiros.</p>
                </div>
                <div className="flex items-center gap-3 bg-zinc-800 p-2 rounded-xl border border-zinc-700 shadow-lg">
                    <button onClick={() => setCurrentDate(new Date(year, month - 1))} className="p-2 hover:bg-zinc-700 rounded-lg text-zinc-400 transition-colors"><Icons.ChevronRight className="w-5 h-5 rotate-180" /></button>
                    <span className="font-bold text-white min-w-[150px] text-center uppercase text-sm tracking-widest">{["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"][month]} {year}</span>
                    <button onClick={() => setCurrentDate(new Date(year, month + 1))} className="p-2 hover:bg-zinc-700 rounded-lg text-zinc-400 transition-colors"><Icons.ChevronRight className="w-5 h-5" /></button>
                </div>
            </div>

            <div className="bg-zinc-900 rounded-3xl border border-zinc-700 overflow-hidden shadow-2xl">
                <div className="grid grid-cols-7 border-b border-zinc-700 bg-zinc-950/50">
                    {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(day => <div key={day} className="py-4 text-center text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{day}</div>)}
                </div>
                <div className="grid grid-cols-7 bg-zinc-900">
                    {days.map((date, idx) => {
                        if (!date) return <div key={idx} className="bg-zinc-950/20 border-b border-r border-zinc-800/50 min-h-[160px]"></div>;
                        
                        const dateStr = date.toISOString().split('T')[0];
                        const dayApts = appointments.filter(a => a.date === dateStr && a.status !== 'cancelled');
                        const dayEvents = calendarEvents.filter(e => e.date === dateStr);
                        const isToday = dateStr === todayStr;

                        return (
                            <div 
                                key={idx} 
                                onClick={() => handleDayClick(dateStr)}
                                className={`relative border-b border-r border-zinc-800/50 min-h-[160px] p-2 transition-all cursor-pointer hover:bg-zinc-800/60 group flex flex-col ${isToday ? 'bg-barber-gold/5' : ''}`}
                            >
                                <div className="flex justify-between items-start mb-2 relative z-20">
                                    <span className={`text-sm font-bold w-8 h-8 flex items-center justify-center rounded-full transition-all ${isToday ? 'bg-barber-gold text-barber-black scale-110 shadow-lg' : 'text-zinc-500 group-hover:text-white'}`}>{date.getDate()}</span>
                                </div>
                                
                                {isOwner && (
                                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                                        <div className="w-12 h-12 rounded-full bg-barber-gold/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all transform scale-50 group-hover:scale-100 border border-barber-gold/40">
                                            <Icons.Plus className="w-6 h-6 text-white" />
                                        </div>
                                    </div>
                                )}

                                <div className="space-y-1.5 overflow-y-auto max-h-[110px] scrollbar-hide relative z-20">
                                    {dayApts.map(apt => (
                                        <div 
                                            key={apt.id} 
                                            onClick={(e) => handleAppointmentClick(e, apt)}
                                            className={`text-[10px] px-2 py-1 rounded border truncate font-medium flex items-center gap-1 cursor-pointer transition-transform hover:scale-105 shadow-sm ${
                                                apt.status === 'completed' 
                                                ? 'bg-green-900/30 border-green-800 text-green-400' 
                                                : 'bg-blue-900/20 border-blue-800/50 text-blue-300'
                                            }`}
                                        >
                                            <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${apt.status === 'completed' ? 'bg-green-500' : 'bg-blue-400'}`}></div>
                                            <span className="truncate">{apt.time} - {apt.customerName} ({formatBRL(apt.price || 0)})</span>
                                        </div>
                                    ))}
                                    
                                    {dayEvents.map(ev => {
                                        const amount = Number(ev.amount) || 0;
                                        return (
                                            <div 
                                                key={ev.id} 
                                                onClick={(e) => handleDeleteEvent(e, ev.id)}
                                                className={`text-[10px] px-2 py-1 rounded border truncate font-bold flex items-center justify-between group/ev shadow-sm transition-colors ${
                                                    amount !== 0 ? (amount < 0 ? 'bg-red-900/30 border-red-700 text-red-400' : 'bg-green-900/30 border-green-700 text-green-400') :
                                                    ev.type === 'reminder' ? 'bg-yellow-900/30 border-yellow-700 text-yellow-400' :
                                                    'bg-zinc-800 border-zinc-700 text-zinc-400'
                                                }`}
                                            >
                                                <div className="flex items-center gap-1 overflow-hidden">
                                                    {amount !== 0 && <Icons.DollarSign className="w-3 h-3 flex-shrink-0" />}
                                                    <span className="truncate">{ev.title}</span>
                                                </div>
                                                <Icons.Trash className="w-3 h-3 opacity-0 group-hover/ev:opacity-100 text-red-400 transition ml-1 flex-shrink-0" />
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in pb-10">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      
      {renderCalendar()}

      {/* MODAL CRIAR EVENTO (MANUAL) */}
      {showEventModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
              <div className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-2xl overflow-hidden shadow-2xl">
                  <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-800/50">
                      <div>
                          <h3 className="text-xl font-bold text-white">Novo Registro</h3>
                          <p className="text-xs text-zinc-500">Dia: {selectedDayStr ? new Date(selectedDayStr).toLocaleDateString('pt-BR') : ''}</p>
                      </div>
                      <button onClick={() => setShowEventModal(false)} className="text-zinc-500 hover:text-white transition p-2">✕</button>
                  </div>
                  <form onSubmit={handleSaveEvent} className="p-6 space-y-5">
                      <div className="grid grid-cols-3 gap-2 p-1 bg-zinc-800 rounded-lg">
                          {(['payment', 'event', 'reminder'] as const).map(type => (
                              <button 
                                key={type}
                                type="button"
                                onClick={() => setEventForm(prev => ({...prev, type}))}
                                className={`py-2 text-[10px] font-bold rounded-md transition uppercase ${eventForm.type === type ? 'bg-barber-gold text-barber-black' : 'text-zinc-500 hover:text-zinc-300'}`}
                              >
                                  {type === 'payment' ? 'Grana' : type === 'event' ? 'Evento' : 'Aviso'}
                              </button>
                          ))}
                      </div>

                      <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-800/50 rounded-lg">
                          <button type="button" onClick={() => setIsExpense(false)} className={`py-2 text-[10px] font-bold rounded-md transition uppercase ${!isExpense ? 'bg-green-600 text-white' : 'text-zinc-500'}`}>Entrada (+)</button>
                          <button type="button" onClick={() => setIsExpense(true)} className={`py-2 text-[10px] font-bold rounded-md transition uppercase ${isExpense ? 'bg-red-600 text-white' : 'text-zinc-500'}`}>Saída (-)</button>
                      </div>

                      <div>
                          <label className="block text-[10px] font-bold text-zinc-500 uppercase mb-1 tracking-widest">Descrição</label>
                          <input type="text" required placeholder="Ex: Produto, Aluguel, Extra..." className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 text-white focus:border-barber-gold outline-none" value={eventForm.title} onChange={e => setEventForm(prev => ({...prev, title: e.target.value}))} />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                          <div>
                              <label className="block text-[10px] font-bold text-zinc-500 uppercase mb-1 tracking-widest">Valor</label>
                              <input type="text" className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 text-white focus:border-barber-gold outline-none font-mono font-bold" value={displayAmount} onChange={e => handleMoneyInput(e.target.value)} />
                          </div>
                          <div className="flex items-center gap-2 pt-6">
                              <input type="checkbox" id="recurring-check" checked={eventForm.isRecurring} onChange={e => setEventForm(prev => ({...prev, isRecurring: e.target.checked}))} className="w-5 h-5 rounded border-zinc-700 bg-zinc-900 text-barber-gold accent-barber-gold cursor-pointer" />
                              <label htmlFor="recurring-check" className="text-[10px] text-zinc-400 font-bold uppercase cursor-pointer">Mensal?</label>
                          </div>
                      </div>

                      <div className="pt-4 flex gap-3">
                          <Button type="button" variant="secondary" fullWidth onClick={() => setShowEventModal(false)}>Cancelar</Button>
                          <Button type="submit" fullWidth>Salvar Dados</Button>
                      </div>
                  </form>
              </div>
          </div>
      )}

      {/* MODAL DETALHES DO AGENDAMENTO */}
      {showDetailModal && selectedAppointment && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
              <div className="bg-zinc-900 border border-zinc-800 w-full max-w-sm rounded-2xl overflow-hidden shadow-2xl">
                  <div className="p-6 border-b border-zinc-800 bg-zinc-800/30">
                      <div className="flex items-center gap-3 mb-1">
                          <div className="w-10 h-10 rounded-full bg-zinc-700 flex items-center justify-center text-zinc-400">
                             <Icons.User className="w-6 h-6" />
                          </div>
                          <div>
                              <h3 className="text-lg font-bold text-white">{selectedAppointment.customerName}</h3>
                              <p className="text-xs text-zinc-400">Cliente</p>
                          </div>
                      </div>
                  </div>
                  <div className="p-6 space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                          <div className="bg-zinc-950/50 p-3 rounded-lg border border-zinc-800">
                              <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider mb-1">Serviço</p>
                              <p className="text-white font-medium text-sm">{selectedAppointment.serviceName}</p>
                          </div>
                          <div className="bg-zinc-950/50 p-3 rounded-lg border border-zinc-800">
                              <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider mb-1">Valor</p>
                              <p className="text-barber-gold font-bold font-mono">{formatBRL(selectedAppointment.price || 0)}</p>
                          </div>
                      </div>
                      
                      <div className="bg-zinc-950/50 p-3 rounded-lg border border-zinc-800 flex justify-between items-center">
                          <div>
                              <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider mb-1">Data e Hora</p>
                              <p className="text-white font-medium text-sm">{selectedAppointment.date} às {selectedAppointment.time}</p>
                          </div>
                          <div className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${selectedAppointment.status === 'completed' ? 'bg-green-900/30 text-green-400' : 'bg-blue-900/30 text-blue-400'}`}>
                              {selectedAppointment.status === 'completed' ? 'Concluído' : 'Agendado'}
                          </div>
                      </div>

                      <div className="pt-4 grid grid-cols-2 gap-3">
                          <button 
                            onClick={handleNoShow}
                            className="bg-red-900/20 hover:bg-red-900/40 border border-red-900/50 text-red-500 py-3 rounded-xl font-bold text-sm transition flex items-center justify-center gap-2"
                          >
                             <Icons.Trash className="w-4 h-4" /> Não veio
                          </button>
                          
                          <button 
                            onClick={handleConfirmAttendance}
                            disabled={selectedAppointment.status === 'completed'}
                            className={`py-3 rounded-xl font-bold text-sm transition flex items-center justify-center gap-2 ${selectedAppointment.status === 'completed' ? 'bg-green-600/50 text-white cursor-not-allowed' : 'bg-green-600 hover:bg-green-500 text-white shadow-lg shadow-green-900/20'}`}
                          >
                             <Icons.CheckCircle className="w-4 h-4" /> 
                             {selectedAppointment.status === 'completed' ? 'Já Confirmado' : 'Confirmar'}
                          </button>
                      </div>
                      <button onClick={() => setShowDetailModal(false)} className="w-full py-3 text-zinc-500 hover:text-white text-xs mt-2">Fechar</button>
                  </div>
              </div>
          </div>
      )}

    </div>
  );
};