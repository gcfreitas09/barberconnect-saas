# BarberConnect SaaS 💈

Um mini-SaaS completo para gestão de barbearias, permitindo agendamentos, controle financeiro detalhado e gestão de equipe.

## 🚀 Funcionalidades

- **Portal do Cliente:** Agendamento intuitivo por unidade, profissional e serviço.
- **Portal do Profissional:** Agenda sincronizada, visualização de atendimentos e status de vínculo.
- **Portal do Dono:** Dashboard de métricas financeiras, fluxo de caixa, gestão de funcionários e perfil da unidade.
- **Financeiro Avançado:**
    - Previsão de recebimentos futuros (Agendamentos - Despesas).
    - Gráficos de composição de lucro e motivos de despesa.
    - Lançamentos manuais e recorrentes.

## 🛠️ Tecnologias

- **Frontend:** React + Tailwind CSS
- **Banco de Dados & Auth:** Supabase
- **IA:** Google Gemini API (para automação de e-mails de recuperação)

## ⚙️ Configuração do Banco de Dados (Supabase)

Para o funcionamento correto do fluxo de caixa e agendamentos, você deve rodar o seguinte script no **SQL Editor** do seu projeto Supabase:

```sql
-- Tabela de Eventos de Calendário e Financeiro
CREATE TABLE IF NOT EXISTS public.calendar_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    barbershop_id UUID NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    date DATE NOT NULL,
    type TEXT CHECK (type IN ('payment', 'event', 'reminder')),
    amount NUMERIC(10,2) DEFAULT 0,
    is_recurring BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de Agendamentos
CREATE TABLE IF NOT EXISTS public.appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    barber_id UUID,
    barber_name TEXT,
    customer_id UUID,
    customer_name TEXT,
    barbershop_id UUID,
    barbershop_name TEXT,
    date DATE,
    time TEXT,
    status TEXT,
    service_name TEXT,
    price NUMERIC(10,2)
);

-- Desabilitar RLS para Testes (Opcional)
ALTER TABLE public.calendar_events DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;
```

## 📦 Como rodar localmente

1. Clone o repositório: `git clone https://github.com/SEU_USUARIO/barberconnect-saas.git`
2. Configure as chaves do Supabase no arquivo `services/supabaseClient.ts`.
3. Certifique-se de que a variável de ambiente `API_KEY` do Google Gemini esteja configurada.
4. Abra o `index.html` em um servidor local (Live Server ou similar).

## 📄 Licença

Este projeto é para fins de demonstração de SaaS.