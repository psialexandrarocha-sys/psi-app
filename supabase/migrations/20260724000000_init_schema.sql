-- Usuárias do sistema (ligado ao Supabase Auth)
create table profiles (
  id uuid references auth.users primary key,
  name text not null,
  role text not null check (role in ('psicologa', 'assistente')),
  created_at timestamptz default now()
);

-- Pacientes
create table patients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text,
  phone text,
  cpf text,
  birth_date date,
  gender text,
  address text,
  profession text,
  education text,
  status text default 'ativo',
  frequency text,
  session_value numeric(10,2),
  approach text,
  treatment_start date,
  notes text,              -- visível só pra role 'psicologa' via RLS
  created_at timestamptz default now()
);

-- Responsáveis (quando a nota/contato é no nome de terceiro)
create table guardians (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid references patients(id) on delete cascade,
  name text not null,
  kinship text,
  phone text,
  email text
);

-- Agendamentos / sessões
create table appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid references patients(id) on delete cascade,
  date date not null,
  start_time time not null,
  end_time time not null,
  status text default 'agendado' check (status in ('agendado','concluido','falta','cancelado','confirmado')),
  modality text check (modality in ('online','presencial')),
  cancel_reason text,
  notes text,
  created_at timestamptz default now()
);

-- Financeiro
create table transactions (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid references patients(id) on delete set null,
  date date not null,
  description text,
  label text,
  value numeric(10,2) not null,
  method text,
  status text default 'pendente' check (status in ('recebido','pendente','cancelado')),
  created_at timestamptz default now()
);

-- Kanban / produtividade
create table kanban_cards (
  id uuid primary key default gen_random_uuid(),
  column_name text not null,
  text text not null,
  position int default 0,
  created_at timestamptz default now()
);

-- Log de auditoria (recomendado para LGPD — quem acessou/alterou o quê)
create table audit_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id),
  action text not null,
  table_name text,
  record_id uuid,
  created_at timestamptz default now()
);

-- Índices para as chaves estrangeiras (Postgres não cria automaticamente)
create index idx_guardians_patient_id on guardians(patient_id);
create index idx_appointments_patient_id on appointments(patient_id);
create index idx_transactions_patient_id on transactions(patient_id);
create index idx_audit_log_user_id on audit_log(user_id);

-- RLS habilitado (policies definidas em migration separada)
alter table profiles enable row level security;
alter table patients enable row level security;
alter table guardians enable row level security;
alter table appointments enable row level security;
alter table transactions enable row level security;
alter table kanban_cards enable row level security;
alter table audit_log enable row level security;
