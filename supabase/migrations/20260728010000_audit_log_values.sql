-- Auditoria como recurso transversal (não exclusivo de um módulo): guarda
-- valor anterior/novo e motivo, além do que já existia (quem/quando/
-- entidade/operação). Qualquer módulo do sistema usa a mesma tabela via
-- src/lib/supabase/audit.ts.

alter table audit_log add column old_value jsonb;
alter table audit_log add column new_value jsonb;
alter table audit_log add column reason text;
