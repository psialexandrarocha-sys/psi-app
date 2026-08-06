-- Menu de ações da Agenda: "Reagendar" marca a sessão original como
-- "reagendada" (mantendo o histórico) e cria uma nova sessão na data
-- escolhida. Precisa desse valor a mais no CHECK de status.

alter table appointments drop constraint if exists appointments_status_check;
alter table appointments add constraint appointments_status_check
  check (status in ('agendado', 'concluido', 'falta', 'cancelado', 'confirmado', 'reagendada'));
