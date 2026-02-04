import React from 'react';
import { Icons } from '../constants';
import { Button } from './Button';

interface LandingPageProps {
  onGetStarted: () => void;
  onLogin: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onGetStarted, onLogin }) => {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 selection:bg-barber-gold/30">
      {/* Header Fixo */}
      <nav className="fixed top-0 w-full z-[100] bg-zinc-950/80 backdrop-blur-md border-b border-zinc-800">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Icons.Scissor className="w-8 h-8 text-barber-gold" />
            <span className="font-bold text-2xl tracking-tighter">BarberConnect</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-zinc-400">
            <a href="#features" className="hover:text-barber-gold transition">Recursos</a>
            <a href="#pricing" className="hover:text-barber-gold transition">Preços</a>
            <a href="#about" className="hover:text-barber-gold transition">Sobre</a>
          </div>
          <div className="flex items-center gap-4">
            <button onClick={onLogin} className="text-sm font-bold text-zinc-400 hover:text-white transition">Entrar</button>
            <Button onClick={onGetStarted} className="px-6 py-2.5 text-sm">Começar Agora</Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-40 pb-20 px-6 relative overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-[500px] bg-barber-gold/10 blur-[120px] rounded-full pointer-events-none"></div>
        <div className="max-w-4xl mx-auto text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-barber-gold/10 border border-barber-gold/20 text-barber-gold text-xs font-bold uppercase tracking-widest mb-8 animate-fade-in">
            🚀 O Futuro da sua Barbearia
          </div>
          <h1 className="text-5xl md:text-7xl font-bold text-white mb-8 tracking-tighter leading-tight">
            Gestão inteligente para <span className="text-barber-gold">Barbeiros de elite.</span>
          </h1>
          <p className="text-xl text-zinc-400 mb-12 max-w-2xl mx-auto leading-relaxed">
            Transforme sua barbearia em um negócio escalável. Agendamentos online, fluxo de caixa detalhado e gestão de equipe em um só lugar.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button onClick={onGetStarted} className="px-10 py-4 text-lg" fullWidth={false}>Criar minha conta grátis</Button>
            <button className="flex items-center gap-2 text-zinc-500 hover:text-white transition font-medium">
              <Icons.Play className="w-5 h-5" /> Ver demonstração
            </button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 px-6 bg-zinc-900/50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-white mb-4">Tudo o que seu negócio precisa</h2>
            <p className="text-zinc-500">Desenvolvido por quem entende de barbearia.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: <Icons.Calendar className="w-10 h-10" />, title: "Agendamento Online", desc: "Seu cliente agenda em 30 segundos pelo celular, sem você precisar atender chamadas." },
              { icon: <Icons.ChartBar className="w-10 h-10" />, title: "Fluxo de Caixa", desc: "Controle total de entradas, despesas e previsão de lucro real por profissional." },
              { icon: <Icons.Users className="w-10 h-10" />, title: "Gestão de Equipe", desc: "Aprovação de barbeiros, comissões automáticas e métricas de desempenho individuais." }
            ].map((f, i) => (
              <div key={i} className="bg-zinc-800 p-8 rounded-3xl border border-zinc-700 hover:border-barber-gold transition group">
                <div className="text-barber-gold mb-6 group-hover:scale-110 transition-transform">{f.icon}</div>
                <h3 className="text-xl font-bold text-white mb-4">{f.title}</h3>
                <p className="text-zinc-400 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section (Essencial para SaaS) */}
      <section id="pricing" className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-white mb-4">Planos que crescem com você</h2>
            <p className="text-zinc-500">Comece grátis e faça o upgrade conforme sua barbearia evolui.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
             <div className="bg-zinc-800 p-8 rounded-3xl border border-zinc-700">
                <h3 className="text-xl font-bold text-white mb-2">Plano Grátis</h3>
                <div className="text-4xl font-bold text-white mb-6">R$ 0<span className="text-sm text-zinc-500">/mês</span></div>
                <ul className="space-y-4 mb-8 text-sm text-zinc-400">
                   <li className="flex items-center gap-2"><Icons.CheckCircle className="w-4 h-4 text-green-500" /> Até 2 Barbeiros</li>
                   <li className="flex items-center gap-2"><Icons.CheckCircle className="w-4 h-4 text-green-500" /> Fluxo de Caixa Básico</li>
                   <li className="flex items-center gap-2"><Icons.CheckCircle className="w-4 h-4 text-green-500" /> Link de Agendamento</li>
                </ul>
                <Button variant="secondary" fullWidth onClick={onGetStarted}>Começar Agora</Button>
             </div>
             <div className="bg-zinc-900 p-8 rounded-3xl border-2 border-barber-gold relative shadow-2xl shadow-barber-gold/10 scale-105">
                <div className="absolute top-0 right-8 -translate-y-1/2 bg-barber-gold text-barber-black text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest">Mais Popular</div>
                <h3 className="text-xl font-bold text-white mb-2">Plano Pro</h3>
                <div className="text-4xl font-bold text-white mb-6">R$ 49<span className="text-sm text-zinc-500">,90/mês</span></div>
                <ul className="space-y-4 mb-8 text-sm text-zinc-400">
                   <li className="flex items-center gap-2"><Icons.CheckCircle className="w-4 h-4 text-barber-gold" /> Barbeiros Ilimitados</li>
                   <li className="flex items-center gap-2"><Icons.CheckCircle className="w-4 h-4 text-barber-gold" /> IA de Atendimento</li>
                   <li className="flex items-center gap-2"><Icons.CheckCircle className="w-4 h-4 text-barber-gold" /> Relatórios Financeiros</li>
                   <li className="flex items-center gap-2"><Icons.CheckCircle className="w-4 h-4 text-barber-gold" /> Suporte VIP 24h</li>
                </ul>
                <Button fullWidth onClick={onGetStarted}>Assinar Plano Pro</Button>
             </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-20 px-6 border-t border-zinc-800 text-center">
        <div className="flex items-center justify-center gap-2 mb-8 opacity-50">
          <Icons.Scissor className="w-6 h-6 text-barber-gold" />
          <span className="font-bold text-xl tracking-tighter">BarberConnect</span>
        </div>
        <p className="text-zinc-600 text-sm">&copy; 2025 BarberConnect SaaS. Todos os direitos reservados.</p>
      </footer>
    </div>
  );
};