-- Soft delete pra appointments e transactions: exclusão nunca mais apaga a
-- linha de fato, só marca `deleted_at`. RLS continua tratando só permissão
-- de acesso (nada muda nas policies aqui) — o filtro de "registro ativo"
-- é responsabilidade da camada de acesso a dados da aplicação
-- (src/lib/supabase/clinica.ts), não do banco. Ver docs/domain-model.md §9.

alter table appointments add column deleted_at timestamptz;
alter table transactions add column deleted_at timestamptz;
