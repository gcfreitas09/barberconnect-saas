import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { User, Appointment, CalendarEvent } from '../types';
import { api } from '../services/mockService';
import { Icons, formatBRL, SUPABASE_SCHEMA_SQL } from '../constants';
import { Button } from './Button';

interface ShopMetricsProps {
  user: User;
}

interface ChartItem {
  label: string;
  value: number;
  type: 'income' | 'expense';
  count: number;
}

export const ShopMetrics: React.FC<ShopMetricsProps> = ({ user }) => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'finance'>('overview');
  const [sqlCopied, setSqlCopied] = useState(false);
  
  // States para Modais
  const [showEntryModal, setShowEntryModal] = useState(false);
  const [selectedMetric, setSelectedMetric] = useState<'gross' | 'expenses' | 'future' | 'net' | null>(null);

  // Form State
  const [displayAmount, setDisplayAmount] = useState('R$ 0,00');
  const [isExpense, setIsExpense] = useState(false);
  const [newRecord, setNewRecord] = useState<Omit<CalendarEvent, 'id' | 'userId' | 'barbershopId'>>({
    title: '',
    amount: 0,
    date: new Date().toISOString().split('T')[0],
    type: 'payment',
    isRecurring: false,
    description: ''
  });

  const fetchData = useCallback(async () => {
    if (user.barbershopId) {
      setLoading(true);
      try {
          const [apts, events] = await Promise.all([
              api.getShopAppointments(user.barbershopId),
              api.getCalendarEvents(user.barbershopId)
          ]);
          setAppointments(apts || []);
          setCalendarEvents(events || []);
          setDbError(false);
      } catch (e: any) {
          console.error("Fetch Metrics Error:", e);
          if (e.message?.includes('calendar_events') || e.code === 'PGRST205' || e.message?.includes('PGRST205')) {
            setDbError(true);
          }
      } finally {
          setLoading(false);
      }
    }
  }, [user.barbershopId]);

  useEffect(() => {
    fetchData();
    const handleSync = () => fetchData();
    window.addEventListener('financial-update', handleSync);
    return () => window.removeEventListener('financial-update', handleSync);
  }, [fetchData]);

  const handleCopySQL = () => {
    navigator.clipboard.writeText(SUPABASE_SCHEMA_SQL);
    setSqlCopied(true);
    setTimeout(() => setSqlCopied(false), 2000);
  };

  const handleMoneyInput = (value: string) => {
    const onlyDigits = value.replace(/\D/g, "");
    const numericValue = Number(onlyDigits) / 100;
    setNewRecord(prev => ({...prev, amount: numericValue}));
    setDisplayAmount(formatBRL(numericValue));
  };

  const handleAddRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user.barbershopId) return;

    const finalAmount = isExpense ? -Math.abs(newRecord.amount || 0) : Math.abs(newRecord.amount || 0);

    try {
        const event = await api.createCalendarEvent({
            ...newRecord,
            amount: finalAmount,
            userId: user.id,
            barbershopId: user.barbershopId
        });

        if (event) {
            setShowEntryModal(false);
            setNewRecord({ title: '', amount: 0, date: new Date().toISOString().split('T')[0], type: 'payment', isRecurring: false, description: '' });
            setDisplayAmount('R$ 0,00');
            setIsExpense(false);
            await fetchData();
            window.dispatchEvent(new CustomEvent('financial-update'));
        }
    } catch (err: any) {
        if (err.code === 'PGRST205' || err.message?.includes('PGRST205')) setDbError(true);
        else alert("Erro ao salvar: " + err.message);
    }
  };

  const removeRecord = async (id: string) => {
    const success = await api.deleteCalendarEvent(id);
    if (success) {
        await fetchData();
        window.dispatchEvent(new CustomEvent('financial-update'));
    }
  };

  // --- CÁLCULOS FINANCEIROS E INSIGHTS ---
  const today = new Date().toISOString().split('T')[0];

  const calculations = useMemo(() => {
    const realizedServices = appointments.filter(a => (a.status === 'completed' || a.status === 'confirmed') && a.date <= today);
    const realizedManualIn = calendarEvents.filter(e => (Number(e.amount) || 0) > 0 && e.date <= today);
    const realizedManualOut = calendarEvents.filter(e => (Number(e.amount) || 0) < 0 && e.date <= today);

    const valRealizedServices = realizedServices.reduce((acc, curr) => acc + (Number(curr.price) || 0), 0);
    const valRealizedIn = realizedManualIn.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
    const valRealizedOut = realizedManualOut.reduce((acc, curr) => acc + Math.abs(Number(curr.amount) || 0), 0);

    const futureServices = appointments.filter(a => a.date > today && a.status !== 'cancelled');
    const futureManualIn = calendarEvents.filter(e => (Number(e.amount) || 0) > 0 && e.date > today);
    const futureManualOut = calendarEvents.filter(e => (Number(e.amount) || 0) < 0 && e.date > today);

    const valFutureServices = futureServices.reduce((acc, curr) => acc + (Number(curr.price) || 0), 0);
    const valFutureIn = futureManualIn.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
    const valFutureOut = futureManualOut.reduce((acc, curr) => acc + Math.abs(Number(curr.amount) || 0), 0);

    const grossCash = valRealizedServices + valRealizedIn;
    const totalExpenses = valRealizedOut;
    const netProfit = (valRealizedServices * 0.5) + valRealizedIn - valRealizedOut;
    const futureNet = (valFutureServices + valFutureIn) - valFutureOut;

    const avgTicket = realizedServices.length > 0 ? (valRealizedServices / realizedServices.length) : 0;
    
    const customerMap = new Map<string, number>();
    realizedServices.forEach(a => {
        customerMap.set(a.customerName, (customerMap.get(a.customerName) || 0) + 1);
    });
    const topCustomers = Array.from(customerMap.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

    return { grossCash, totalExpenses, netProfit, futureNet, avgTicket, topCustomers, lists: { realizedServices, realizedManualIn, realizedManualOut, futureServices, futureManualIn, futureManualOut } };
  }, [appointments, calendarEvents, today]);

  const getChartData = (): { title: string, items: ChartItem[], total: number } => {
    const groupData = (items: { label: string, value: number, type: 'income' | 'expense' }[]) => {
        const map = new Map<string, ChartItem>();
        items.forEach(i => {
            const existing = map.get(i.label);
            if (existing) {
                existing.value += i.value;
                existing.count += 1;
            } else {
                map.set(i.label, { label: i.label, value: i.value, type: i.type, count: 1 });
            }
        });
        return Array.from(map.values()).sort((a, b) => b.value - a.value);
    };

    if (selectedMetric === 'gross') {
        const services = calculations.lists.realizedServices.map(a => ({ label: a.serviceName || 'Serviço Diverso', value: Number(a.price) || 0, type: 'income' as const }));
        const manual = calculations.lists.realizedManualIn.map(e => ({ label: e.title, value: Number(e.amount) || 0, type: 'income' as const }));
        return { title: 'Detalhamento de Receita Bruta', items: groupData([...services, ...manual]), total: calculations.grossCash };
    }
    if (selectedMetric === 'expenses') {
        const manual = calculations.lists.realizedManualOut.map(e => ({ label: e.title, value: Math.abs(Number(e.amount) || 0), type: 'expense' as const }));
        return { title: 'Detalhamento de Despesas', items: groupData(manual), total: calculations.totalExpenses };
    }
    if (selectedMetric === 'future') {
        const services = calculations.lists.futureServices.map(a => ({ label: `(Futuro) ${a.serviceName || 'Serviço'}`, value: Number(a.price) || 0, type: 'income' as const }));
        const manualIn = calculations.lists.futureManualIn.map(e => ({ label: `(Futuro) ${e.title}`, value: Number(e.amount) || 0, type: 'income' as const }));
        const manualOut = calculations.lists.futureManualOut.map(e => ({ label: `(Futuro) ${e.title}`, value: Math.abs(Number(e.amount) || 0), type: 'expense' as const }));
        return { title: 'Previsão de Fluxo Futuro', items: groupData([...services, ...manualIn, ...manualOut]), total: calculations.futureNet };
    }
    if (selectedMetric === 'net') {
        return { title: 'Composição do Lucro Real', items: [ { label: 'Serviços (Parte da Barbearia 50%)', value: calculations.grossCash - calculations.lists.realizedManualIn.reduce((a,b) => a + (Number(b.amount)||0),0) , type: 'income', count: calculations.lists.realizedServices.length }, { label: 'Outras Entradas', value: calculations.lists.realizedManualIn.reduce((a,b) => a + (Number(b.amount)||0),0), type: 'income', count: calculations.lists.realizedManualIn.length }, { label: 'Despesas Totais', value: calculations.totalExpenses, type: 'expense', count: calculations.lists.realizedManualOut.length } ], total: calculations.netProfit }
    }
    return { title: '', items: [], total: 0 };
  };

  if (dbError) {
    return (
      <div className="max-w-3xl mx-auto p-10 bg-zinc-900 border-2 border-dashed border-red-500 rounded-3xl animate-fade-in text-center shadow-2xl mt-10">
          <Icons.AlertTriangle className="w-20 h-20 text-red-500 mx-auto mb-6" />
          <h2 className="text-3xl font-bold text-white mb-4">Ação Necessária: Configurar Banco</h2>
          <p className="text-zinc-400 mb-8 max-w-md mx-auto">Para que o financeiro funcione, você precisa criar a tabela de eventos no seu Supabase. Clique no botão abaixo para copiar o script.</p>
          
          <div className="relative group mb-8">
            <div className="absolute top-4 right-4 z-10">
                <button 
                  onClick={handleCopySQL}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-xs transition shadow-xl active:scale-95 ${sqlCopied ? 'bg-green-600 text-white' : 'bg-barber-gold text-barber-black hover:bg-yellow-600'}`}
                >
                    {sqlCopied ? <Icons.CheckDouble className="w-4 h-4" /> : <Icons.Copy className="w-4 h-4" />}
                    {sqlCopied ? 'Copiado!' : 'Copiar Script SQL'}
                </button>
            </div>
            <div className="text-left bg-black p-6 rounded-2xl font-mono text-[10px] text-green-500/80 overflow-x-auto max-h-[250px] border border-zinc-800 shadow-inner custom-scrollbar">
                <pre className="whitespace-pre-wrap">{SUPABASE_SCHEMA_SQL}</pre>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <Button onClick={() => window.open('https://supabase.com/dashboard', '_blank')} variant="outline" fullWidth>Abrir Painel do Supabase</Button>
            <Button onClick={() => fetchData()} fullWidth>Já configurei, testar agora</Button>
          </div>
      </div>
    );
  }

  if (loading) return <div className="flex flex-col items-center justify-center py-20 animate-pulse text-zinc-500">Carregando dados...</div>;

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in pb-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
                <h2 className="text-3xl font-bold text-white flex items-center gap-3">
                    <Icons.ChartBar className="text-barber-gold" /> Painel Financeiro
                </h2>
                <p className="text-zinc-400 mt-1">Dados consolidados do calendário e atendimentos.</p>
            </div>
            
            <div className="flex bg-zinc-800 p-1 rounded-xl border border-zinc-700 shadow-lg">
                <button onClick={() => setActiveTab('overview')} className={`px-5 py-2 rounded-lg text-xs font-bold transition uppercase tracking-wider ${activeTab === 'overview' ? 'bg-barber-gold text-barber-black' : 'text-zinc-400 hover:text-white'}`}>Resumo</button>
                <button onClick={() => setActiveTab('finance')} className={`px-5 py-2 rounded-lg text-xs font-bold transition uppercase tracking-wider ${activeTab === 'finance' ? 'bg-barber-gold text-barber-black' : 'text-zinc-400 hover:text-white'}`}>Extrato</button>
            </div>
        </div>

        {activeTab === 'overview' ? (
            <div className="space-y-8">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 animate-fade-in">
                    <div onClick={() => setSelectedMetric('gross')} className="bg-zinc-800 p-6 rounded-2xl border border-zinc-700 shadow-xl cursor-pointer hover:border-barber-gold transition group relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition"><Icons.DollarSign className="w-16 h-16 text-green-500" /></div>
                        <p className="text-zinc-500 text-[10px] font-bold uppercase mb-2 tracking-widest">Total Bruto em Caixa</p>
                        <h3 className="text-3xl font-bold text-white">{formatBRL(calculations.grossCash)}</h3>
                        <p className="text-[10px] text-zinc-500 mt-2 flex items-center gap-1 group-hover:text-barber-gold transition"><Icons.Search className="w-3 h-3" /> Ver composição</p>
                    </div>

                    <div onClick={() => setSelectedMetric('expenses')} className="bg-zinc-800 p-6 rounded-2xl border border-zinc-700 shadow-xl cursor-pointer hover:border-red-500 transition group relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition"><Icons.ChartBar className="w-16 h-16 text-red-500" /></div>
                        <p className="text-zinc-500 text-[10px] font-bold uppercase mb-2 tracking-widest">Despesas Pagas</p>
                        <h3 className="text-3xl font-bold text-red-400">-{formatBRL(calculations.totalExpenses)}</h3>
                        <p className="text-[10px] text-zinc-500 mt-2 flex items-center gap-1 group-hover:text-red-400 transition"><Icons.Search className="w-3 h-3" /> Ver motivos</p>
                    </div>

                    <div onClick={() => setSelectedMetric('future')} className="bg-zinc-800 p-6 rounded-2xl border border-zinc-700 shadow-xl cursor-pointer hover:border-blue-500 transition group relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition"><Icons.Calendar className="w-16 h-16 text-blue-500" /></div>
                        <p className="text-zinc-500 text-[10px] font-bold uppercase mb-2 tracking-widest">Fluxo Previsto (Futuro)</p>
                        <h3 className={`text-3xl font-bold ${calculations.futureNet >= 0 ? 'text-blue-400' : 'text-red-400'}`}>{formatBRL(calculations.futureNet)}</h3>
                        <p className="text-[10px] text-zinc-500 mt-2 flex items-center gap-1 group-hover:text-blue-400 transition"><Icons.Search className="w-3 h-3" /> Receitas - Despesas</p>
                    </div>

                    <div onClick={() => setSelectedMetric('net')} className="bg-zinc-900 p-6 rounded-2xl border border-barber-gold/40 ring-1 ring-barber-gold/20 shadow-2xl cursor-pointer hover:bg-zinc-900/80 transition relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition"><Icons.CheckDouble className="w-16 h-16 text-barber-gold" /></div>
                        <p className="text-barber-gold text-[10px] font-bold uppercase mb-2 tracking-widest">Lucro Líquido Real (50%)</p>
                        <h3 className={`text-3xl font-bold ${calculations.netProfit >= 0 ? 'text-green-400' : 'text-red-600'}`}>{formatBRL(calculations.netProfit)}</h3>
                        <p className="text-[10px] text-zinc-500 mt-2 flex items-center gap-1 group-hover:text-barber-gold transition"><Icons.Search className="w-3 h-3" /> Ver detalhe</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="bg-zinc-800 p-6 rounded-2xl border border-zinc-700 shadow-xl flex items-center gap-4">
                            <div className="p-3 bg-barber-gold/10 rounded-xl text-barber-gold"><Icons.DollarSign className="w-8 h-8" /></div>
                            <div><p className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest">Ticket Médio</p><h4 className="text-2xl font-bold text-white">{formatBRL(calculations.avgTicket)}</h4></div>
                        </div>
                        <div className="bg-zinc-800 p-6 rounded-2xl border border-zinc-700 shadow-xl flex items-center gap-4">
                            <div className="p-3 bg-blue-500/10 rounded-xl text-blue-500"><Icons.Users className="w-8 h-8" /></div>
                            <div><p className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest">Clientes Únicos</p><h4 className="text-2xl font-bold text-white">{calculations.topCustomers.length}</h4></div>
                        </div>
                    </div>
                    <div className="bg-zinc-800 rounded-2xl border border-zinc-700 overflow-hidden shadow-xl">
                        <div className="p-4 bg-zinc-900/50 border-b border-zinc-700 flex items-center gap-2"><Icons.CheckCircle className="w-4 h-4 text-barber-gold" /><h3 className="text-sm font-bold text-white uppercase tracking-wider">Ranking Clientes Fiéis</h3></div>
                        <div className="p-4 space-y-4">
                            {calculations.topCustomers.length === 0 ? <p className="text-zinc-600 text-xs italic text-center py-4">Sem atendimentos.</p> : calculations.topCustomers.map((cust, i) => (<div key={i} className="flex justify-between items-center group"><div className="flex items-center gap-3"><span className="text-[10px] font-bold text-zinc-600 w-4">{i + 1}.</span><span className="text-sm text-zinc-300 group-hover:text-white transition">{cust.name}</span></div><span className="text-xs bg-zinc-700 text-zinc-400 px-2 py-0.5 rounded-md font-bold">{cust.count}x</span></div>))}
                        </div>
                    </div>
                </div>
            </div>
        ) : (
            <div className="animate-fade-in space-y-6">
                <div className="bg-zinc-800 rounded-2xl border border-zinc-700 overflow-hidden shadow-2xl">
                    <div className="p-6 border-b border-zinc-700 flex justify-between items-center bg-zinc-900/30">
                        <h3 className="font-bold text-white text-lg">Extrato de Lançamentos</h3>
                        <button onClick={() => { setShowEntryModal(true); setDisplayAmount('R$ 0,00'); setIsExpense(false); }} className="text-xs bg-barber-gold text-barber-black px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-yellow-600 transition shadow-xl active:scale-95"><Icons.Plus className="w-5 h-5" /> Novo Lançamento</button>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-zinc-900/50 text-zinc-500 text-[10px] uppercase font-bold tracking-widest"><tr><th className="px-6 py-5">Data</th><th className="px-6 py-5">Descrição</th><th className="px-6 py-5">Tipo</th><th className="px-6 py-5">Valor</th><th className="px-6 py-5 text-right">Ação</th></tr></thead>
                            <tbody className="divide-y divide-zinc-700/50">
                                {calendarEvents.filter(e => (Number(e.amount) || 0) !== 0).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(record => (
                                    <tr key={record.id} className={`text-sm hover:bg-zinc-700/20 transition group ${record.date > today ? 'opacity-40' : ''}`}>
                                        <td className="px-6 py-4 text-zinc-400">{new Date(record.date).toLocaleDateString('pt-BR')}</td>
                                        <td className="px-6 py-4"><div className="flex flex-col"><span className="text-white font-bold">{record.title}</span>{record.isRecurring && <span className="text-[9px] text-barber-gold uppercase font-bold">Recorrente</span>}</div></td>
                                        <td className="px-6 py-4"><span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${record.type === 'payment' ? 'bg-blue-900/30 text-blue-400' : 'bg-zinc-700 text-zinc-400'}`}>{record.type === 'payment' ? 'Financeiro' : record.type === 'reminder' ? 'Lembrete' : 'Evento'}</span></td>
                                        <td className={`px-6 py-4 font-mono font-bold ${Number(record.amount) >= 0 ? 'text-green-400' : 'text-red-400'}`}>{formatBRL(Number(record.amount) || 0)}</td>
                                        <td className="px-6 py-4 text-right"><button onClick={() => removeRecord(record.id)} className="text-zinc-600 hover:text-red-500 opacity-0 group-hover:opacity-100 transition p-2"><Icons.Trash className="w-5 h-5" /></button></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        )}
    </div>
  );
};