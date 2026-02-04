
import React, { useState, useEffect } from 'react';
import { AuthScreen } from './components/AuthScreen';
import { LandingPage } from './components/LandingPage';
import { CustomerDashboard } from './components/CustomerDashboard';
import { BarberDashboard } from './components/BarberDashboard';
import { ShopProfile } from './components/ShopProfile';
import { ShopMetrics } from './components/ShopMetrics';
import { ShopEmployees } from './components/ShopEmployees';
import { ShopUnit } from './components/ShopUnit';
// Added Button import to fix the "Cannot find name 'Button'" error
import { Button } from './components/Button';
import { User, UserRole } from './types';
import { Icons } from './constants';
import { api } from './services/mockService';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState<string>('landing');
  const [showLaunchChecklist, setShowLaunchChecklist] = useState(false);

  useEffect(() => {
    const initializeSession = async () => {
        const storedUser = localStorage.getItem('barber_user');
        if (storedUser) {
          try {
            const user = JSON.parse(storedUser);
            setCurrentUser(user);
            determineView(user);

            const freshUser = await api.getUserById(user.id);
            if (freshUser) {
                setCurrentUser(freshUser);
                localStorage.setItem('barber_user', JSON.stringify(freshUser));
                determineView(freshUser);
            }
          } catch (e) {
            localStorage.removeItem('barber_user');
            setCurrentView('landing');
          }
        } else {
            setCurrentView('landing');
        }
        setLoading(false);
    };

    initializeSession();
  }, []);

  const determineView = (user: User) => {
      if (user.role === UserRole.BARBER) {
          if (!user.barbershopId) {
             setCurrentView('unit');
          } else {
             setCurrentView(prev => (prev === 'unit' || prev === 'landing' || prev === 'auth') ? 'calendar' : prev);
          }
      } else if (user.role === UserRole.SHOP_OWNER) {
          setCurrentView('calendar');
          // Mostra checklist para novos donos
          const hasSeen = localStorage.getItem(`launch_check_${user.id}`);
          if (!hasSeen) setShowLaunchChecklist(true);
      } else {
          setCurrentView('book');
      }
  };

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    determineView(user);
  };

  const dismissChecklist = () => {
      if (currentUser) localStorage.setItem(`launch_check_${currentUser.id}`, 'true');
      setShowLaunchChecklist(false);
  }

  const handleLogout = () => {
    localStorage.removeItem('barber_user');
    setCurrentUser(null);
    setCurrentView('landing');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="animate-pulse text-barber-gold flex flex-col items-center gap-2">
           <Icons.Scissor className="w-8 h-8 animate-spin" />
           <span className="text-zinc-400 text-sm">Carregando BarberConnect...</span>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    if (currentView === 'landing') {
      return <LandingPage onGetStarted={() => setCurrentView('auth')} onLogin={() => setCurrentView('auth')} />;
    }
    return <AuthScreen onLogin={handleLogin} />;
  }

  const isOwner = currentUser.role === UserRole.SHOP_OWNER;
  const isBarber = currentUser.role === UserRole.BARBER;

  return (
    <div className="min-h-screen bg-zinc-900 text-zinc-100 flex flex-col">
      <header className="bg-black/50 backdrop-blur-md border-b border-zinc-800 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
                <Icons.Scissor className="w-6 h-6 text-barber-gold" />
                <span className="font-bold text-xl tracking-tight hidden sm:block">BarberConnect</span>
            </div>

            <nav className="flex items-center gap-1 ml-4 sm:ml-8 overflow-x-auto no-scrollbar">
               {(isBarber || isOwner) ? (
                 <>
                   {(isOwner || (isBarber && currentUser.barbershopId)) && (
                       <button 
                         onClick={() => setCurrentView('calendar')}
                         className={`px-3 py-1.5 rounded-md text-sm font-medium transition whitespace-nowrap flex items-center gap-1 ${currentView === 'calendar' ? 'bg-zinc-800 text-barber-gold' : 'text-zinc-400 hover:text-white'}`}
                       >
                         <Icons.Calendar className="w-4 h-4" />
                         Calendário
                       </button>
                   )}
                   
                   {isOwner && (
                       <>
                           <button 
                             onClick={() => setCurrentView('employees')}
                             className={`px-3 py-1.5 rounded-md text-sm font-medium transition whitespace-nowrap flex items-center gap-1 ${currentView === 'employees' ? 'bg-zinc-800 text-barber-gold' : 'text-zinc-400 hover:text-white'}`}
                           >
                             <Icons.Users className="w-4 h-4" />
                             Equipe
                           </button>
                           <button 
                             onClick={() => setCurrentView('metrics')}
                             className={`px-3 py-1.5 rounded-md text-sm font-medium transition whitespace-nowrap flex items-center gap-1 ${currentView === 'metrics' ? 'bg-zinc-800 text-barber-gold' : 'text-zinc-400 hover:text-white'}`}
                           >
                             <Icons.ChartBar className="w-4 h-4" />
                             Financeiro
                           </button>
                           <button 
                             onClick={() => setCurrentView('shop-profile')}
                             className={`px-3 py-1.5 rounded-md text-sm font-medium transition whitespace-nowrap flex items-center gap-1 ${currentView === 'shop-profile' ? 'bg-zinc-800 text-barber-gold' : 'text-zinc-400 hover:text-white'}`}
                           >
                             <Icons.MapPin className="w-4 h-4" />
                             Perfil
                           </button>
                       </>
                   )}
                 </>
               ) : (
                 <>
                   <button onClick={() => setCurrentView('book')} className={`px-3 py-1.5 rounded-md text-sm font-medium transition whitespace-nowrap ${currentView === 'book' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-white'}`}>Home</button>
                   <button onClick={() => setCurrentView('appointments')} className={`px-3 py-1.5 rounded-md text-sm font-medium transition whitespace-nowrap ${currentView === 'appointments' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-white'}`}>Meus Agendamentos</button>
                 </>
               )}
            </nav>
          </div>
          
          <div className="flex items-center gap-4">
             <div className="hidden sm:block text-right">
                <p className="text-sm font-medium text-white">{currentUser.name}</p>
                <p className="text-[10px] text-barber-gold font-bold uppercase tracking-widest">{currentUser.role === UserRole.SHOP_OWNER ? 'Dono do Negócio' : (currentUser.role === UserRole.BARBER ? 'Profissional' : 'Cliente')}</p>
             </div>
             <button onClick={handleLogout} className="p-2 bg-zinc-800 hover:bg-zinc-700 rounded-full transition text-zinc-400 hover:text-white" title="Sair"><Icons.LogOut className="w-5 h-5" /></button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto px-4 py-8 w-full">
        {showLaunchChecklist && isOwner && (
            <div className="mb-8 bg-zinc-800 border-2 border-barber-gold/30 p-6 rounded-3xl animate-fade-in relative overflow-hidden group shadow-2xl">
                <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition pointer-events-none"><Icons.CheckDouble className="w-32 h-32 text-barber-gold" /></div>
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative z-10">
                    <div>
                        <h2 className="text-xl font-bold text-white mb-2 flex items-center gap-2"><Icons.CheckCircle className="text-barber-gold" /> Boas-vindas ao BarberConnect!</h2>
                        <p className="text-zinc-400 text-sm max-w-xl">Preparamos um checklist rápido para você começar a faturar com seu novo SaaS agora mesmo.</p>
                    </div>
                    <Button variant="secondary" onClick={dismissChecklist} className="text-xs">Entendi, ocultar isso</Button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8 relative z-10">
                    {[
                        { icon: <Icons.MapPin />, title: "Perfil Completo", desc: "Adicione fotos e endereço no menu 'Perfil'.", done: !!currentUser.barbershopId },
                        { icon: <Icons.Users />, title: "Equipe Ativa", desc: "Aprove novos barbeiros no menu 'Equipe'.", done: false },
                        { icon: <Icons.CheckDouble />, title: "Divulgação", desc: "Copie seu link de agendamento e poste no Instagram.", done: false }
                    ].map((step, i) => (
                        <div key={i} className="bg-zinc-900/50 p-4 rounded-2xl border border-zinc-700 flex items-start gap-3">
                            <div className={`p-2 rounded-lg ${step.done ? 'bg-green-500/20 text-green-500' : 'bg-barber-gold/10 text-barber-gold'}`}>{step.icon}</div>
                            <div>
                                <h4 className="text-xs font-bold text-white uppercase tracking-wider">{step.title}</h4>
                                <p className="text-[11px] text-zinc-500 mt-1">{step.desc}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        )}

        {currentView === 'employees' && isOwner ? (
            <ShopEmployees user={currentUser} />
        ) : currentView === 'metrics' && isOwner ? (
            <ShopMetrics user={currentUser} />
        ) : currentView === 'shop-profile' && isOwner ? (
            <ShopProfile user={currentUser} />
        ) : currentView === 'unit' && isBarber ? (
            <ShopUnit user={currentUser} onJoin={() => {}} />
        ) : (isBarber || isOwner) ? (
          <BarberDashboard user={currentUser} view={currentView as any} />
        ) : (
          <CustomerDashboard user={currentUser} view={currentView as any} />
        )}
      </main>
      
      <footer className="border-t border-zinc-800 py-6 text-center text-zinc-600 text-sm">
        <p>&copy; {new Date().getFullYear()} BarberConnect SaaS.</p>
      </footer>
    </div>
  );
};

export default App;
