-- Vínculo entre transações e sessões concluídas (pacote/sessão avulsa).
-- Cada sessão pode estar ligada a no máximo uma transação; uma transação
-- pode ter várias sessões vinculadas (pacote). Se a transação for
-- excluída, a sessão volta a ficar disponível pra vincular de novo
-- (on delete set null), em vez de perder o agendamento.

alter table transactions add column package_size integer;
alter table appointments add column transaction_id uuid references transactions(id) on delete set null;
create index idx_appointments_transaction_id on appointments(transaction_id);
