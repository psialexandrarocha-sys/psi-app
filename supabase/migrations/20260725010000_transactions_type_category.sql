-- Financeiro: suporta Receita/Despesa, categoria, contexto e anexos (item 5
-- da spec). "attachments" guarda só os nomes dos arquivos por enquanto — não
-- há bucket de Storage configurado ainda, então nenhum arquivo é enviado de
-- verdade, só o nome fica registrado (mesmo comportamento do protótipo de
-- referência).

alter table transactions
  add column type text not null default 'receita' check (type in ('receita', 'despesa')),
  add column category text,
  add column context text,
  add column attachments text[] not null default '{}';

alter table transactions drop constraint if exists transactions_status_check;
alter table transactions add constraint transactions_status_check
  check (status in ('recebido', 'pendente', 'cancelado', 'reembolsado'));
