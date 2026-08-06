-- Sigilo de prontuário (spec seção 2 e 3): só quem tem role = 'psicologa'
-- acessa a tabela patients diretamente (que inclui a coluna "notes").
-- A assistente passa a usar a view patients_admin, que omite "notes" por
-- completo — a proteção fica no banco (RLS + coluna fora da view), não só
-- escondida na tela.

drop policy if exists "patients: acesso total para autenticadas" on patients;

create policy "psicologa_full_access" on patients
  for all
  to authenticated
  using (
    (select role from profiles where id = auth.uid()) = 'psicologa'
  );

create view patients_admin as
  select id, name, email, phone, cpf, birth_date, gender, address,
         profession, education, status, frequency, session_value,
         approach, treatment_start, created_at
  from patients;

grant select, insert, update on patients_admin to authenticated;
