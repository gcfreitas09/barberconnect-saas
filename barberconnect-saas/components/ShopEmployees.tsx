import React, { useEffect, useState } from 'react';
import { User, Appointment, UserRole } from '../types';
import { api } from '../services/mockService';
import { Icons } from '../constants';

interface ShopEmployeesProps {
  user: User;
}

export const ShopEmployees: React.FC<ShopEmployeesProps> = ({ user }) => {
  const [team, setTeam] = useState<User[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBarber, setSelectedBarber] = useState<User | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchData = async () => {
    if (user.barbershopId) {
      if (team.length === 0) setLoading(true);
      
      const [teamData, aptData] = await Promise.all([
          api.getShopTeam(user.barbershopId),
          api.getShopAppointments(user.barbershopId)
      ]);
      setTeam(teamData);
      setAppointments(aptData);
      
      if (selectedBarber) {
          const updated = teamData.find(t => t.id === selectedBarber.id);
          if (updated) setSelectedBarber(updated);
          else setSelectedBarber(null); 
      }
      
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user.barbershopId]);

  const handleApprove = async (barberId: string) => {
      setErrorMessage(null);
      setProcessingId(barberId);
      
      try {
        const result = await api.approveBarber(barberId);
        if (result.success) {
            await fetchData();
        } else {
            setErrorMessage(result.message || "Erro desconhecido ao aprovar");
        }
      } catch (error: any) {
        setErrorMessage(error.message);
      }
      
      setProcessingId(null);
  }

  const handleReject = async (barberId: string) => {
      setErrorMessage(null);
      setProcessingId(barberId);
      
      try {
        const result = await api.removeBarber(barberId);
        if (result.success) {
            await fetchData();
            if (selectedBarber?.id === barberId) setSelectedBarber(null);
        } else {
             setErrorMessage(result.message || "Erro desconhecido ao remover");
        }
      } catch (error: any) {
        setErrorMessage(error.message);
      }
      
      setProcessingId(null);
  }

  if (loading) {
    return <div className="text-center py-20 text-zinc-500">Carregando equipe...</div>;
  }

  const getBarberStats = (barberId: string) => {
    const barberApts = appointments.filter(a => a.barberId === barberId);
    
    const completed = barberApts.filter(a => a.status === 'confirmed' || a.status === 'completed');
    const pending = barberApts.filter(a => a.status === 'pending');
    
    const revenue = completed.length * 45;
    
    const upcoming = barberApts
        .filter(a => new Date(`${a.date}T${a.time}`) >= new Date())
        .sort((a, b) => new Date(`${a.date}T${a.time}`).getTime() - new Date(`${b.date}T${b.time}`).getTime())
        .slice(0, 5);

    const history = barberApts
        .filter(a => new Date(`${a.date}T${a.time}`) < new Date())
        .sort((a, b) => new Date(`${b.date}T${b.time}`).getTime() - new Date(`${a.date}T${a.time}`).getTime())
        .slice(0, 5);

    return { total: barberApts.length, completedCount: completed.length, pendingCount: pending.length, revenue, upcoming, history };
  };

  const selectedStats = selectedBarber ? getBarberStats(selectedBarber.id) : null;

  return (
    <div className="max-w-6xl mx-auto animate-fade-in pb-10">
      
      {/* ERROR BANNER */}
      {errorMessage && (
          <div className="mb-6 bg-red-900/20 border border-red-800 p-4 rounded-xl">
              <div className="flex items-start gap-3">
                  <div className="p-2 bg-red-900/50 rounded-lg text-red-500">
                      <Icons.Trash className="w-5 h-5" />
                  </div>
                  <div>
                      <h3 className="font-bold text-red-400">Ação Bloqueada pelo Banco de Dados</h3>
                      <p className="text-zinc-300 text-sm mt-1 mb-2">{errorMessage}</p>
                      <div className="bg-black/40 p-3 rounded-lg border border-red-900/30">
                          <p className="text-xs text-zinc-500 mb-1 font-mono">⚠️ Copie e rode no SQL Editor do Supabase:</p>
                          <code className="text-xs text-green-400 font-mono block select-all">
                              alter table users disable row level security;
                          </code>
                      </div>
                  </div>
              </div>
          </div>
      )}

      <div className="mb-6">
        <h2 className="text-2xl font-bold text-white mb-2">Gestão de Equipe</h2>
        <p className="text-zinc-400 text-sm">Selecione um profissional para ver métricas detalhadas.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1 space-y-4">
            <div className="bg-zinc-800 rounded-xl border border-zinc-700 overflow-hidden">
                <div className="p-4 bg-zinc-900/50 border-b border-zinc-700 font-medium text-zinc-300">
                    Membros da Equipe ({team.length})
                </div>
                <div className="divide-y divide-zinc-700/50">
                    {team.map(member => (
                        <div 
                            key={member.id}
                            onClick={() => setSelectedBarber(member)}
                            className={`p-4 cursor-pointer hover:bg-zinc-700/30 transition flex items-center gap-3 ${selectedBarber?.id === member.id ? 'bg-barber-gold/10 border-l-4 border-barber-gold' : 'border-l-4 border-transparent'}`}
                        >
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                                member.role === UserRole.SHOP_OWNER ? 'bg-purple-900/30 text-purple-400' :
                                member.isVerified ? 'bg-zinc-700 text-zinc-300' : 'bg-yellow-900/30 text-yellow-500'
                            }`}>
                                <Icons.User className="w-5 h-5" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className={`text-sm font-bold truncate ${selectedBarber?.id === member.id ? 'text-barber-gold' : 'text-white'}`}>
                                    {member.name}
                                </p>
                                <p className="text-xs text-zinc-500 truncate">{member.role === UserRole.SHOP_OWNER ? 'Dono' : 'Barbeiro'}</p>
                            </div>
                            {/* Oculta bolinha de pendente se for o DONO */}
                            {!member.isVerified && member.role !== UserRole.SHOP_OWNER && (
                                <span className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse" title="Pendente"></span>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </div>

        <div className="md:col-span-2">
            {selectedBarber && selectedStats ? (
                <div className="space-y-6 animate-fade-in">
                    <div className="bg-zinc-800 rounded-xl border border-zinc-700 p-6">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
                            <div className="flex items-center gap-4">
                                <div className="w-16 h-16 rounded-full bg-zinc-700 flex items-center justify-center text-zinc-400">
                                    <Icons.User className="w-8 h-8" />
                                </div>
                                <div>
                                    <h3 className="text-xl font-bold text-white">{selectedBarber.name}</h3>
                                    <p className="text-zinc-400 text-sm">{selectedBarber.email}</p>
                                    
                                    {/* VISUALIZAÇÃO CORRIGIDA DO BADGE */}
                                    {selectedBarber.role === UserRole.SHOP_OWNER ? (
                                        <span className="inline-block mt-2 px-2 py-0.5 rounded text-xs font-medium bg-purple-900/30 text-purple-400 border border-purple-900/50">
                                            Dono (Admin)
                                        </span>
                                    ) : (
                                        <span className={`inline-block mt-2 px-2 py-0.5 rounded text-xs font-medium ${selectedBarber.isVerified ? 'bg-green-900/30 text-green-400' : 'bg-yellow-900/30 text-yellow-400'}`}>
                                            {selectedBarber.isVerified ? 'Ativo' : 'Pendente de Aprovação'}
                                        </span>
                                    )}
                                </div>
                            </div>
                            <div className="text-left sm:text-right">
                                <p className="text-xs text-zinc-500 uppercase tracking-wider">Faturamento Total</p>
                                <p className="text-2xl font-bold text-barber-gold">R$ {selectedStats.revenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                            </div>
                        </div>

                        {!selectedBarber.isVerified && selectedBarber.id !== user.id && selectedBarber.role !== UserRole.SHOP_OWNER && (
                            <div className="bg-yellow-900/20 border border-yellow-700/50 rounded-lg p-4 mb-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                                <div className="text-sm text-yellow-200">
                                    <span className="font-bold">Atenção:</span> Este profissional solicitou entrada na sua barbearia.
                                </div>
                                <div className="flex gap-2 w-full sm:w-auto">
                                    <button 
                                        onClick={() => handleReject(selectedBarber.id)}
                                        disabled={!!processingId}
                                        className="flex-1 sm:flex-none px-4 py-2 bg-red-900/20 text-red-400 hover:bg-red-900/40 border border-red-900/50 rounded-lg text-sm font-medium transition disabled:opacity-50"
                                    >
                                        Recusar
                                    </button>
                                    <button 
                                        onClick={() => handleApprove(selectedBarber.id)}
                                        disabled={!!processingId}
                                        className="flex-1 sm:flex-none px-4 py-2 bg-green-600 hover:bg-green-500 text-white rounded-lg text-sm font-bold shadow-lg shadow-green-900/20 transition flex items-center justify-center gap-2 disabled:opacity-50"
                                    >
                                        {processingId === selectedBarber.id ? 'Processando...' : (
                                            <>
                                                <Icons.CheckCircle className="w-4 h-4" /> Aprovar
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        )}

                        {selectedBarber.isVerified && selectedBarber.id !== user.id && (
                             <div className="pt-4 border-t border-zinc-700 flex justify-end">
                                <button 
                                    onClick={() => handleReject(selectedBarber.id)}
                                    disabled={!!processingId}
                                    className="text-xs text-red-500 hover:text-red-400 hover:underline disabled:opacity-50"
                                >
                                    Remover da equipe
                                </button>
                             </div>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-zinc-800 p-4 rounded-xl border border-zinc-700">
                            <div className="text-zinc-500 text-xs mb-1">Serviços Concluídos</div>
                            <div className="text-2xl font-bold text-white flex items-center gap-2">
                                {selectedStats.completedCount}
                                <Icons.CheckCircle className="w-4 h-4 text-green-500" />
                            </div>
                        </div>
                        <div className="bg-zinc-800 p-4 rounded-xl border border-zinc-700">
                            <div className="text-zinc-500 text-xs mb-1">Agendamentos Futuros</div>
                            <div className="text-2xl font-bold text-white flex items-center gap-2">
                                {selectedStats.upcoming.length}
                                <Icons.Calendar className="w-4 h-4 text-barber-gold" />
                            </div>
                        </div>
                    </div>

                    <div className="bg-zinc-800 rounded-xl border border-zinc-700 overflow-hidden">
                        <div className="p-4 border-b border-zinc-700 font-bold text-white flex items-center gap-2">
                            <Icons.Clock className="w-4 h-4 text-barber-gold" />
                            Agenda Futura
                        </div>
                        {selectedStats.upcoming.length === 0 ? (
                            <div className="p-8 text-center text-zinc-500 text-sm">Nenhum agendamento futuro.</div>
                        ) : (
                            <div className="divide-y divide-zinc-700/50">
                                {selectedStats.upcoming.map(apt => (
                                    <div key={apt.id} className="p-4 flex justify-between items-center hover:bg-zinc-700/20">
                                        <div>
                                            <p className="font-medium text-white">{apt.time} - {apt.date}</p>
                                            <p className="text-xs text-zinc-400">Cliente: {apt.customerName}</p>
                                        </div>
                                        <span className="text-xs font-bold px-2 py-1 rounded bg-zinc-900 text-zinc-300">
                                            Corte Masculino
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            ) : (
                <div className="bg-zinc-800/50 rounded-xl border border-zinc-700 border-dashed p-12 text-center h-full flex flex-col items-center justify-center">
                    <div className="p-4 bg-zinc-800 rounded-full mb-4 text-zinc-600">
                        <Icons.User className="w-8 h-8" />
                    </div>
                    <p className="text-zinc-400 font-medium">Selecione um membro da equipe</p>
                    <p className="text-zinc-600 text-sm mt-1">Veja insights detalhados sobre desempenho e agenda.</p>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};