# Roadmap do Produto — ARM Psicologia

Documento vivo, atualizado a cada funcionalidade relevante. Referência pra
qualquer decisão futura — antes de propor algo novo, checar se já está
contemplado ou conflita com o que está aqui. Complementa (não substitui)
`docs/domain-model.md`, que é a referência detalhada do domínio Agenda ×
Financeiro × Pacotes.

## Módulos do sistema (visão completa)

Agenda · Pacientes · Prontuário · Financeiro · Pacotes · Documentos
Psicológicos · Recibos · Nota Fiscal · Dashboard · Relatórios · Auditoria ·
Usuários · Permissões · Configurações da Clínica · Integrações futuras.

## Funcionalidades já implementadas

- **Autenticação**: login/logout, rotas protegidas via `proxy.ts`/middleware.
- **Pacientes**: cadastro completo (dados pessoais, endereço, dados
  clínicos), notas clínicas com confidencialidade por papel (`patients` com
  notes vs. view `patients_admin` sem notes, pra role "assistente").
- **Agenda**: criação de sessão avulsa e recorrente (semanal/quinzenal),
  visualizações Dia/Semana/Mês, ações Confirmar/Marcar como realizada/
  Marcar falta/Reagendar/Desmarcar com motivo/Excluir (uma ou recorrência),
  guards de transição de estado (§ domain-model.md). Exclusão de recorrência
  limitada a sessões ativas; confirmação obrigatória pra excluir (P0),
  cancelar ou reagendar (P1.6) sessão com vínculo financeiro.
- **Financeiro**: lançamento de receita/despesa, categorias, status
  (Pendente/Recebido/Cancelado/Reembolsado), exportação CSV. Máquina de
  estados mínima (P1.8): `Pendente → Cancelado` e `Recebido → Reembolsado`,
  ambos terminais, com confirmação obrigatória quando há sessão `Concluído`
  vinculada. Indicador de `Reembolsado` no resumo financeiro (P1.9).
  "Receita do mês" (tela Início) corrigida pra excluir despesas pagas do
  total, alinhada exatamente à fórmula de `recebido` (P1.10).
- **Pacotes (parcial)**: `packageSize` na transação; vínculo de sessões
  Concluídas via checklist na criação ou no modal "Detalhes do recebimento"
  (vincular/desvincular); cálculo de consumo já corrigido pra contar só
  sessões ainda Concluídas; confirmação obrigatória (não bloqueio) ao
  vincular sessão que ultrapassaria a capacidade do pacote (P1.7); transação
  em estado terminal (Cancelado/Reembolsado) não aceita novo vínculo (P1.8).
- **Produtividade**: kanban básico (colunas fixas, drag-and-drop).
- **RLS básica**: habilitada em todas as tabelas, hoje permissiva
  (`using(true)`) pra qualquer usuária autenticada — sem granularidade por
  profissional ainda (ver Riscos).

## Em desenvolvimento (sequência combinada Agenda × Financeiro)

1. ~~Modelo de domínio documentado~~
2. ~~Guards de transição de estado~~
3. ~~Corrigir cálculo de consumo de pacote~~
4. ~~Ação "Marcar falta"~~
5. ~~Soft delete~~
6. ~~Auditoria~~ — `src/lib/supabase/audit.ts`, transversal, instrumentado em `appointments`/`transactions`
6.1. ~~Identidade de paciente por `patientId` em todo o sistema~~ (P1.1–P1.5) — matching por nome eliminado por completo (recorrência, Pacientes, Financeiro, `SelectInput`, navegação "Ver paciente")
6.2. ~~Correções de consistência do vínculo financeiro~~ (P1.6 — confirmação em cancelar/reagendar; P1.7 — guard de over-consumo de pacote; P1.8 — máquina de estados mínima de `Transaction`; P1.9 — indicador de `Reembolsado` no Dashboard; P1.10 — correção de `Inicio.receitaMes`)
6.3. ~~Refactor do padrão de confirmação duplicado~~ (P1.11) — manutenção estrutural, extraído componente `ConfirmScreen` compartilhado entre as 8 telas de confirmação, sem alterar nenhuma regra de negócio
7. **Automação de regras financeiras** — próximo eixo funcional, ainda sem data. Revisado numa rodada de revisão arquitetural: **não** começa pelo motor de políticas configurável (jsonb/prioridade, domain-model.md §3) — isso é abstração antecipada pro estágio atual (1 profissional). Primeiro passo, se/quando virar prioridade, é regra fixa no código; motor configurável só sob gatilho real (2º profissional precisando mudar regra sem deploy)

## Planejadas (ainda não iniciadas)

- **Prontuário clínico**: evoluções, anexos, escalas, hipóteses
  diagnósticas, encaminhamentos, histórico de alterações.
- **Documentos Psicológicos**: geração de recibos, declarações, atestados,
  laudos, contratos.
- **Nota Fiscal**: emissão (provavelmente via integração externa).
- **Dashboard/Relatórios**: indicadores clínicos e financeiros além do que
  existe hoje (metas, ocupação de agenda, evolução mensal).
- **Usuários/Permissões**: multi-profissional, multi-clínica, perfis
  (psicólogo/secretário/administrador/supervisor) com permissões próprias.
- **Configurações da Clínica**: políticas de cancelamento, políticas de
  consumo de pacote (§3 do domain-model.md), preferências gerais.
- **Integrações futuras**: assinatura eletrônica de documentos, integração
  real com Google Calendar (hoje existe um botão "Conectar Google" na
  Agenda sem nenhuma função — ver Riscos).
- **Importação de dados do Clinvi** (planilha) — item do spec original,
  ainda não iniciado.
- **Deploy em produção** (Vercel) — item do spec original, ainda não
  iniciado.

## Débitos técnicos

| Item | Onde | Status |
|---|---|---|
| Guards de transição de estado só no frontend | `ClinicaApp.tsx` (`isSessionActive`) | Registrado em domain-model.md §9 — mover pra camada de domínio/aplicação; RLS fica só autorização, nunca regra de negócio |
| ~~`audit_log` existe no schema mas nunca é escrito pelo app~~ | Resolvido (item 6) — `src/lib/supabase/audit.ts` | — |
| ~~Exclusões são hard delete~~ | Resolvido (item 5) — `deleteAppointment`/`deleteTransaction` fazem soft delete | — |
| Filtro de soft delete depende de toda leitura passar por `activeAppointmentsQuery`/`activeTransactionsQuery` (decisão consciente: não é RLS) | `src/lib/supabase/clinica.ts` | Convenção de time; migra pra repository/domain service quando existir |
| Auditoria não cobre Pacientes/Kanban ainda | — | Instrumentar quando esses módulos entrarem em uma sequência de trabalho |
| Operações multi-entidade (ex.: `deleteTransaction`) não são atômicas | `src/lib/supabase/clinica.ts` | Transação real de banco (RPC com rollback) quando a arquitetura permitir |
| RLS permissiva (`using(true) with check(true)`) em todas as tabelas | `supabase/migrations/20260724010000_rls_policies.sql` | Aceitável enquanto for 1 profissional; precisa ficar granular antes de multi-profissional virar realidade |
| Sem coluna `professional_id`/`clinic_id` em `patients`/`appointments`/`transactions` | schema | Preparação estrutural planejada (domain-model.md §6), não implementada |
| ~~Guards de transição/exclusão só no frontend~~ (P0 concluído) | `ClinicaApp.tsx` — `activeSeriesSessions`, confirmação de exclusão com vínculo financeiro | Validado por testes de lógica + UI real. Débito de "só frontend" continua registrado (ver domain-model.md §9) |
| ~~Exclusão de transação em Financeiro sem confirmação~~ (P1.3 concluído) | `Financeiro`/`TransactionDetailModal` — `linkedSessionsFor`, tela `confirmarExcluir` | Validado por testes de UI, incluindo transação de pacote e os dois caminhos de exclusão |
| UX: "Excluir recorrência" a partir de sessão de histórico não avisa que ela mesma não será removida | `SessionActionModal` | Mensagem mais explícita — avaliar em rodada de UX |
| ~~Matching de recorrência por nome do paciente~~ (P1.1 concluído) | `ClinicaApp.tsx` — `sameRecurrenceSeries`, agora por `patientId` | Validado por testes de UI com pacientes homônimos e paciente renomeada |
| `patientId`+horário+dia da semana é heurística, não identidade de série de verdade | `sameRecurrenceSeries()` | `seriesId`/`recurrenceGroupId` persistido — fora de escopo até virar necessidade real |
| ~~Matching por nome fora da recorrência~~ (P1.2 concluído) | `ClinicaApp.tsx` — `PatientProfile`, `TransactionModal`, `addTransaction`, `Guardian`, `patientValue` | Validado por testes de UI com pacientes homônimas (criação de transação, vínculo, perfil) |
| ~~`SelectInput` de paciente usava nome como valor~~ (P1.4 concluído) | `ClinicaApp.tsx` — `patientOptionLabel()` | Resolvido: value é `patientId`; label desambigua homônimas com nascimento/e-mail/data de cadastro |
| ~~Navegação "Ver paciente" por nome, não por patientId~~ (P1.5 concluído) | `SessionActionModal`, `Agenda`, shell (`goToPatient`/`openPatientId`), `Pacientes` | Resolvido: `patientId` de ponta a ponta, `.find(p => p.name === ...)` eliminado. Revisão final confirmou nenhuma regressão — ver domain-model.md §9 |
| ~~Cancelar/reagendar sessão com vínculo financeiro sem aviso~~ (P1.6 concluído) | `SessionActionModal`, `DesmarcarForm` | Resolvido: confirmação explícita reaproveitando o padrão do P0.1; `handleDesmarcar`/`handleReagendar` inalterados — ver domain-model.md §4 |
| ~~Vincular sessão a pacote sem checar capacidade~~ (P1.7 concluído) | `TransactionDetailModal` | Resolvido: confirmação explícita (não bloqueio) quando o vínculo ultrapassaria `packageSize` — ver domain-model.md §3 |
| ~~Transaction sem transição pós-criação além de "marcar como recebido"~~ (P1.8 concluído) | `TransactionDetailModal`, `clinica.ts` — `updateTransactionStatus()` | Resolvido: `Pendente → Cancelado` e `Recebido → Reembolsado`, ambas terminais; sem afforance de retorno nem transição pra `Reembolsado`/`Cancelado` fora dessas duas — ver domain-model.md §3 |
| ~~Padrão visual de confirmação duplicado 8 vezes (`SessionActionModal` ×4, `TransactionDetailModal` ×4)~~ (P1.11 concluído) | `ClinicaApp.tsx` | Resolvido: extraído componente presentacional `ConfirmScreen`; manutenção estrutural, sem alterar nenhuma regra de negócio — ver domain-model.md §9 |
| ~~`Reembolsado` não entra em nenhum total do Dashboard do Financeiro~~ (P1.9 concluído) | `Financeiro` em `ClinicaApp.tsx` — indicador `reembolsado` | Resolvido: 4ª linha na legenda; `recebido` não mudou de fórmula, Donut sem fatia nova — ver domain-model.md §3 |
| ~~`Inicio.receitaMes` sem filtro de `type`, somava despesas pagas como receita~~ (P1.10 concluído) | `Inicio` em `ClinicaApp.tsx` | Resolvido: `f.type !== "despesa"` adicionado, alinhado exatamente à fórmula de `recebido` — ver domain-model.md §3. Nota: a nota anterior desta linha descrevia o bug como "omissão de Reembolsado", o que era impreciso — corrigido na documentação |
| `pendentesFin` (card "Pendências" do Início) também não filtra por `type`, mistura receita+despesa pendentes numa única contagem | `Inicio` em `ClinicaApp.tsx` | Achado durante o P1.10, não avaliado — é contagem, não soma monetária, pode ser design intencional; decisão pra rodada própria |

## Riscos arquiteturais

- **Auditoria implementada, mas ainda sem UI de consulta/restauração** —
  `audit_log`/`logAudit` (item 6, domain-model.md §7) já registra quem,
  quando, valor anterior/novo em toda escrita de `appointments`/
  `transactions`; falta uma tela pra consultar esse histórico ou restaurar
  a partir dele (não há UI de restauração hoje).
- **Integridade de estado depende só do client** — os guards de transição
  são só React; alguém com acesso direto à API (chave anon + JWT válido)
  ainda pode aplicar uma transição inválida hoje.
- **Sem testes automatizados** — nenhum teste unitário/integração no
  projeto até agora; toda verificação até aqui foi manual (typecheck/build/
  lint + inspeção visual, quando possível).
- **"Conectar Google" é decorativo** — botão existe na Agenda
  ([ClinicaApp.tsx:873](../src/components/clinica/ClinicaApp.tsx:873)) sem
  `onClick`, pode confundir quem usa o sistema achando que a integração já
  funciona.
- **Volume/escala não testados** — nada foi validado com uma base grande de
  pacientes/sessões (paginação, índices além dos criados por FK, performance
  de filtros no client em vez de no banco).

## Oportunidades de melhoria / sugestões de evolução

Consolidado das análises anteriores (Agenda×Financeiro, guards de estado,
consumo de pacote) — ver histórico de conversas pra detalhe de cada uma:

- Renomear "Iniciar sessão" pra algo que não sugira um estado intermediário
  inexistente (efeito é terminal: Concluído).
- Contador de "vínculos financeiros inconsistentes" no Dashboard (sessões
  vinculadas que saíram do estado Concluído) — a ideia original dependia de
  Pendências genéricas (domain-model.md §4.1), hoje adiada sem gatilho ativo
  (ver P1.6, que resolveu o gap principal sem essa entidade); precisa de
  desenho próprio se for retomada antes disso.
- Filtragem/paginação no lado do banco pras listas de Agenda/Financeiro,
  antes que o volume de dados justifique isso tecnicamente.

## Auditorias de maturidade

Nenhuma realizada ainda. Serão feitas ao final de módulos importantes,
avaliando Agenda, Financeiro, Prontuário, Pacientes, Documentos, Segurança,
UX, Performance, Arquitetura, Backup, Auditoria e LGPD — nota de 0 a 10 com
justificativa, comparando ao nível de maturidade de mercado (nunca copiando
um produto específico).
