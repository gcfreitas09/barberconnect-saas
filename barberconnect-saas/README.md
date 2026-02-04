# BarberConnect SaaS 💈

> **A plataforma definitiva para gestão de barbearias modernas.** 

O BarberConnect é um Mini-SaaS (Software as a Service) focado em alta performance para barbearias. Ele resolve o problema de agendamento, gestão de equipe e controle financeiro em uma única interface elegante e rápida.

## 💎 Diferenciais Técnicos
- **Multi-Tenant (Conceitual):** Estrutura preparada para múltiplas unidades.
- **Financeiro Inteligente:** Cálculo automático de lucro líquido (50/50) e projeção de faturamento futuro.
- **Interface Premium:** Design escuro (Dark Mode) com detalhes em dourado, inspirado em barbearias de luxo.
- **IA Integration:** Recuperação de senha e automação de e-mails via Google Gemini API.

## 🛠️ Funcionalidades Principais

### 👤 Para Clientes
- **Agendamento em 3 passos:** Escolha a unidade, o barbeiro e o serviço.
- **Histórico Completo:** Gestão de seus próprios cortes e horários.

### ✂️ Para Profissionais
- **Agenda Sincronizada:** Calendário visual para ver o dia de trabalho.
- **Status de Vínculo:** Sistema de solicitação para entrar em uma unidade.

### 💼 Para Donos (Dashboard Administrativo)
- **Painel de Métricas:** Ticket médio, ranking de clientes fiéis e saúde financeira.
- **Gestão de Equipe:** Aprovação/Remoção de barbeiros com um clique.
- **Extrato Financeiro:** Lançamentos manuais de despesas e entradas extras.

## 🚀 Como Configurar (Quick Start)

### 1. Banco de Dados (Supabase)
O projeto utiliza Supabase para persistência. Você precisa rodar o script SQL abaixo no seu painel do Supabase para criar as tabelas necessárias:

```sql
-- Rode isso no SQL Editor do Supabase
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
```

### 2. Variáveis de Ambiente
O sistema utiliza a `@google/genai` para inteligência. Certifique-se de ter sua chave configurada no ambiente.

## 📈 Roadmap de Vendas (Sugestão de Monetização)
Este projeto foi estruturado para ser vendido no modelo de assinatura:
- **Plano Basic:** R$ 49,90/mês (Até 2 barbeiros)
- **Plano Premium:** R$ 99,90/mês (Equipe ilimitada + Relatórios Avançados)

---
Desenvolvido com foco em UX/UI e escalabilidade.