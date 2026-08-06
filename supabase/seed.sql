-- Dados de exemplo para desenvolvimento local (supabase db reset)

-- profiles depende de auth.users, então precisa existir um usuário criado via
-- Supabase Auth (signup) antes. Troque o UUID abaixo pelo id retornado.
-- insert into profiles (id, name, role) values
--   ('00000000-0000-0000-0000-000000000001', 'Alexandra Rocha', 'psicologa'),
--   ('00000000-0000-0000-0000-000000000002', 'Ana Assistente', 'assistente');

insert into patients (id, name, email, phone, status, frequency, session_value, approach, treatment_start, notes)
values
  ('11111111-1111-1111-1111-111111111111', 'Maria Silva', 'maria.silva@example.com', '11999990001', 'ativo', 'semanal', 200.00, 'TCC', '2026-01-10', 'Paciente em acompanhamento por ansiedade.'),
  ('22222222-2222-2222-2222-222222222222', 'João Pereira', 'joao.pereira@example.com', '11999990002', 'ativo', 'quinzenal', 180.00, 'Psicanálise', '2025-11-03', null);

insert into guardians (patient_id, name, kinship, phone, email)
values
  ('11111111-1111-1111-1111-111111111111', 'Carla Silva', 'mãe', '11999990003', 'carla.silva@example.com');

insert into appointments (patient_id, date, start_time, end_time, status, modality)
values
  ('11111111-1111-1111-1111-111111111111', '2026-07-28', '14:00', '15:00', 'agendado', 'presencial'),
  ('22222222-2222-2222-2222-222222222222', '2026-07-29', '10:00', '11:00', 'confirmado', 'online');

insert into transactions (patient_id, date, description, label, value, method, status)
values
  ('11111111-1111-1111-1111-111111111111', '2026-07-14', 'Sessão semanal', 'sessão', 200.00, 'pix', 'recebido'),
  ('22222222-2222-2222-2222-222222222222', '2026-07-15', 'Sessão quinzenal', 'sessão', 180.00, 'cartão', 'pendente');

insert into kanban_cards (column_name, text, position)
values
  ('a fazer', 'Organizar prontuários de julho', 1),
  ('em andamento', 'Enviar relatório para escola do João', 1),
  ('concluído', 'Confirmar agenda da semana', 1);
