# Modelo de domínio — Agenda como fonte da verdade

Este documento é a referência viva do domínio Agenda × Financeiro × Pacotes.
Antes de implementar qualquer funcionalidade nova nessa área, checar se ela
respeita o que está aqui. Se não respeitar, atualizar este documento primeiro
(com aprovação explícita), depois o código.

## 0. Princípio arquitetural

A **Agenda é a entidade central do domínio**. Financeiro, Pacotes, Relatórios,
Dashboard e Documentos não têm regras de negócio próprias e independentes —
eles **reagem a eventos emitidos pela Agenda**. Nenhum módulo deve alterar o
estado de uma sessão como efeito colateral da sua própria lógica interna; a
mudança de estado sempre parte da Agenda, e os outros módulos escutam.

Na prática (dado que hoje é uma app client-heavy em React + Supabase, sem um
message broker), isso significa: **toda transição de estado passa por um
único ponto de entrada** (uma função "transitionSession", ainda não
implementada — item 2 da sequência combinada), que:

1. valida o guard de transição (§2);
2. verifica se há vínculo financeiro e, se houver impacto, abre o fluxo de
   decisão do usuário (§4) — nunca decide sozinha;
3. aplica a mudança de estado no banco;
4. grava o evento de domínio correspondente (§6/§7);
5. dispara os "reactors" registrados pra esse evento — hoje: atualização de
   estado local do React; no futuro: qualquer side-effect novo (ex.: gerar
   recibo) se registra como reactor do evento, não como código acoplado
   dentro do handler da Agenda.

Handlers hoje espalhados (`handleIniciar`, `handleConfirmar`, `handleDesmarcar`,
`handleReagendar`) devem convergir pra esse único ponto de entrada quando os
guards forem implementados (item 2 da sequência).

## 1. Estados da sessão

Exatamente 6 — deliberadamente simples, por decisão do produto:

- **Agendado**
- **Confirmado**
- **Concluído**
- **Falta**
- **Cancelado**
- **Reagendado**

Cobrança, recibo emitido, nota fiscal emitida etc. **não são estados da
sessão** — são atributos do Financeiro (`transactions.status`,
`transactions.receipt_issued_at` etc., a modelar quando chegarmos lá). A
sessão nunca deve carregar informação financeira no seu próprio `status`.

## 2. Transições e guards

| De | Para | Ação (UI) | Guard obrigatório |
|---|---|---|---|
| — | Agendado | Novo evento / nova ocorrência de recorrência | — |
| Agendado | Confirmado | Confirmar sessão | só a partir de Agendado |
| Agendado, Confirmado | Concluído | Marcar como realizada (renomear "Iniciar sessão") | só a partir de Agendado/Confirmado |
| Agendado, Confirmado | Falta | Marcar falta *(implementado — item 4 do §8)* | só a partir de Agendado/Confirmado, e só se a data+hora da sessão já passaram (`sessionDateTime <= agora`). Permite correção retroativa (marcar falta de sessão de semanas atrás); nunca permite marcar falta de sessão futura. Toda marcação (inclusive correções tardias) é registrada na auditoria (§7). |
| Agendado, Confirmado | Cancelado | Desmarcar com motivo | bloqueado se `status ∈ {Concluído, Cancelado, Reagendado}` |
| Agendado, Confirmado | Reagendado (+ nova sessão Agendado) | Reagendar | bloqueado se `status ∈ {Concluído, Cancelado, Reagendado}` |
| qualquer estado | *(excluído)* | Excluir agendamento/recorrência | soft delete; se `transaction_id` setado, exige confirmação explícita (§9, P0.1) |

Concluído, Cancelado e Reagendado são terminais (sem transição de volta) —
mantido assim por ora; se algum dia precisar de "desfazer conclusão", isso
entra como transição nova explícita, não como bypass do guard.

## 3. Sessão consumida × sessão paga (dois conceitos separados)

Dois eixos independentes, nunca fundidos num só campo:

- **Consumo de pacote** (`Agenda`/`Pacotes`): a sessão ocupou uma vaga do
  pacote do paciente. Hoje é sempre manual (vínculo explícito via
  `TransactionDetailModal`, com guard de over-consumo — P1.7); automação
  futura, se/quando vier, começa por regra fixa no código, não por política
  configurável (ver revisão abaixo).
- **Pagamento** (`Financeiro`): a transação está Recebida, Pendente,
  Cancelada ou Reembolsada. Vive inteiramente em `transactions.status`.

Uma sessão pode ser **consumida sem estar paga** (pacote pago adiantado, sessão
ainda não "gasta" financeiramente) ou **paga sem consumir pacote** (sessão
avulsa). O sistema nunca deve inferir uma coisa a partir da outra.

**Máquina de estados de `Transaction` (implementado — P1.8):** `Pendente →
Cancelado` e `Recebido → Reembolsado` são as únicas transições pós-criação.
`Cancelado`/`Reembolsado` são terminais (sem transição de saída) e deixam de
ser candidatos válidos pra **novos** vínculos de sessão — vínculos já
existentes nunca são desfeitos automaticamente, e `consumido`/`restante`/
`esgotado` continuam exatamente derivados como antes, sem olhar pro status
da transação. Ver P1.8 abaixo pro detalhe completo.

**Tratamento de `Reembolsado` no Dashboard (implementado — P1.9):** a
legenda do resumo financeiro ganhou uma 4ª linha, "Reembolsado", com a
mesma soma por mês que `cancelado` já fazia. `recebido` **não muda de
fórmula** — uma transação `Reembolsado` já deixa de compor `recebido`
sozinha, pela própria mudança de status (não existe dupla dedução). A
Donut continua binária (recebido/pendente), sem fatia pra Reembolsado —
mesmo tratamento que `Cancelado` já tinha. Tabela, filtro, badge e CSV não
foram tocados (já incluíam Reembolsado corretamente antes do P1.9). Ver
P1.9 abaixo pro detalhe completo.

**`Inicio.receitaMes` (implementado — P1.10):** a nota anterior (P1.9)
descrevia esse débito como "mesma omissão de Reembolsado" — **impreciso,
corrigido aqui.** `Reembolsado` já estava corretamente excluído antes desta
correção, pela própria checagem `status === "Recebido"`. O bug real era
outro: `receitaMes` nunca filtrou por `type`, então uma despesa marcada
"Recebido" (paga) inflava indevidamente a "Receita do mês" — um erro de
valor, não uma omissão de indicador. Corrigido adicionando `f.type !==
"despesa"` ao filtro existente, alinhando `receitaMes` exatamente à fórmula
de `recebido`. Ver P1.10 abaixo pro detalhe completo.

### Mecanismo de políticas de consumo (configurável)

Em vez de código fixo tipo `if (falta) then consome`, o consumo de pacote é
decidido por uma tabela de políticas por evento + condição, avaliada no
momento em que o evento de domínio acontece:

```
package_consumption_policies
  id
  clinic_id            -- qual clínica essa política vale (§6)
  trigger_event         text   -- 'SessãoConcluída' | 'SessãoMarcadaComoFalta' | 'SessãoCancelada'
  condition              jsonb  -- ex.: {"cancelled_by": "clinica"} ou {"hours_before": 24, "comparator": "gte"}
  consumes_package_slot boolean
  priority               int    -- primeira política que casar, na ordem de prioridade, vale
```

Exemplos de linhas que essa tabela deve suportar sem mudar código, só dado:

| trigger_event | condition | consumes_package_slot |
|---|---|---|
| SessãoMarcadaComoFalta | `{}` (sempre) | `true` |
| SessãoCancelada | `{"cancelled_by": "paciente", "hours_before": {"lt": 24}}` | `true` |
| SessãoCancelada | `{"cancelled_by": "paciente", "hours_before": {"gte": 24}}` | `false` |
| SessãoCancelada | `{"cancelled_by": "clinica"}` | `false` |

**Revisado numa rodada de revisão arquitetural (pós-P1.5):** este motor
configurável (jsonb/prioridade) **não é mais o primeiro passo** de qualquer
automação de consumo — é abstração antecipada pro estágio atual (1
profissional, sem necessidade de mudar regra sem deploy). Se/quando
automatizar consumo virar prioridade real, o primeiro passo é uma regra
fixa no código (sem este schema); a tabela configurável acima fica **adiada
indefinidamente**, só implementada sob gatilho objetivo: um segundo
profissional/papel administrativo precisando mudar a regra sem depender de
um deploy. Até lá, o schema **não** nasce pronto antecipadamente — só é
criado quando esse gatilho ocorrer de fato.

**Regra de negócio já implementada, independente dessa automação (P1.7,
guard de over-consumo):** vincular manualmente uma sessão a um pacote que já
atingiu sua capacidade **não é bloqueado automaticamente** — o sistema exige
confirmação explícita antes de prosseguir, permitindo a exceção consciente
quando for uma decisão deliberada da psicóloga. Ver P1.7 abaixo pro detalhe
completo. Essa regra é independente do motor de políticas acima: não
consome nem lê nenhuma política configurável, é uma checagem local no
momento da vinculação manual.

## 4. Cancelar/reagendar com vínculo: nunca bloqueia, exige confirmação explícita

**Implementado (P1.6).** Cancelar ou reagendar é **um fato clínico que
realmente aconteceu** — a transição de estado da sessão **nunca é
bloqueada** por causa de um vínculo financeiro. O que muda é o que acontece
com esse vínculo:

- Se a sessão **não** tem vínculo financeiro/pacote: cancela ou reagenda
  direto, sem nenhum passo extra (comportamento preservado).
- Se a sessão **tem** `transaction_id` preenchido: uma tela de confirmação
  explícita aparece **antes** de abrir o formulário de reagendar/desmarcar,
  deixando claro que o vínculo existente não é alterado automaticamente e
  que a nova sessão (reagendamento) ou a nova cobrança (se "manter cobrança"
  for escolhida ao desmarcar) nascem **sem** herdar esse vínculo. "Cancelar"
  volta ao menu sem nenhuma alteração; "Continuar" só abre o formulário já
  existente — a transição em si acontece exatamente como sempre aconteceu.

**Decisão registrada numa revisão arquitetural (pós-P1.5):** o mecanismo
**não é** uma Pendência persistida (§4.1, permanece não implementada) nem
um predicado refinado de "vínculo ativo" (que consideraria o status da
própria transação) — é a checagem crua já usada no P0.1,
`transactionId != null`, reaproveitada como confirmação pontual no momento
da ação. Não há registro de que a confirmação foi vista, nem estado
"resolvido" — é só um aviso, repetido sempre que a condição for verdadeira.
Ver P1.6 abaixo pro detalhe completo da implementação e dos testes.

### 4.1. Pendências — conceito genérico, não exclusivo do Financeiro (adiado)

**Decisão registrada numa revisão arquitetural (pós-P1.5): este conceito
não está na implementação atual nem é a próxima etapa planejada.** O gap
que ele resolveria (avisar quando cancelar/reagendar deixa um vínculo
financeiro sem decisão) já foi coberto de forma mais simples pela
confirmação explícita do P1.6 (§4) — sem persistir nada, sem entidade
própria. Pendência como entidade persistida só volta a fazer sentido sob
gatilho objetivo: a mesma situação reaparecer repetidamente a ponto da
confirmação pontual do P1.6 virar ruído ignorado (sinal de que falta a
capacidade de "vi isso e decidi ignorar, sem precisar agir agora"). Até lá,
o design abaixo é só uma direção registrada, não uma implementação prevista.

Pendência é um conceito do domínio, não uma tabela do Financeiro. Outros
tipos de pendência vão existir no futuro (documento não assinado, nota
fiscal não emitida, recibo não gerado etc.) — a mesma estrutura deve
atender qualquer módulo, não uma solução ad-hoc por módulo.

Desenho alvo (não implementado agora — só direção, sem gatilho ativo):

```
pendencies
  id
  type            text   -- 'vinculo_financeiro' | 'documento' | 'assinatura' | 'nota_fiscal' | 'recibo' | ...
  related_table   text   -- ex.: 'appointments'
  related_id      uuid   -- ex.: id da sessão
  status          text   -- 'aberta' | 'resolvida'
  context         jsonb  -- dados específicos do tipo (ex.: transaction_id envolvido)
  created_at
  resolved_at
  resolved_by
```

Qualquer módulo cria uma linha aqui quando gera uma pendência; Dashboard e
Agenda só precisam ler `pendencies` filtrando por `status = 'aberta'` e
`related_table`/`related_id` relevantes — não precisam conhecer o tipo
específico de cada pendência pra exibi-la genericamente (contagem, badge,
lista).

## 5. Eventos de domínio

| Evento | Emitido quando | Dado mínimo carregado |
|---|---|---|
| `SessãoCriada` | nova sessão inserida (avulsa ou ocorrência de recorrência) | `session_id`, `patient_id`, `date`, `start`, `end` |
| `SessãoConfirmada` | Agendado → Confirmado | `session_id` |
| `SessãoConcluída` | Agendado/Confirmado → Concluído | `session_id`, `patient_id` |
| `SessãoCancelada` | → Cancelado | `session_id`, `reason` — se `transaction_id` presente, confirmação explícita no momento da ação (§4, P1.6), sem decisão registrada |
| `SessãoReagendada` | → Reagendado (+ nova sessão) | `session_id_original`, `session_id_nova` — mesma confirmação de §4 quando aplicável |
| `SessãoMarcadaComoFalta` | Agendado/Confirmado → Falta | `session_id`, `patient_id` |
| `PagamentoCriado` | nova transação inserida | `transaction_id`, `value`, `context` |
| `PagamentoRecebido` | `transactions.status` → Recebido | `transaction_id`, `method` |
| `PagamentoEstornado` | `transactions.status` → Reembolsado | `transaction_id` |
| `PacoteConsumido` | sessão vinculada a transação com `package_size` | `transaction_id`, `session_id` |
| `PacoteRestaurado` | sessão desvinculada de transação com `package_size` | `transaction_id`, `session_id` |

**Emissão técnica (pragmática pro estágio atual):** cada evento vira uma
linha na tabela de auditoria (§7) — que passa a servir tanto de trilha de
auditoria quanto de log de eventos de domínio. Não introduzir fila/broker
externo agora; o próprio Postgres + uma tabela bem desenhada bastam pro
volume de uma clínica. Reavaliar só se/quando houver múltiplas clínicas
concorrentes de verdade.

## 6. Preparação multi-profissional / multi-clínica (schema, sem funcionalidade nova)

Sem implementar agora, mas o schema deve nascer pronto:

- Nova tabela `clinics` (`id`, `name`, `created_at`) — hoje sempre 1 linha.
- `profiles.clinic_id` (referencia `clinics`) — hoje sempre a mesma clínica.
- `patients.professional_id`, `appointments.professional_id`,
  `transactions.professional_id` (referenciam `profiles.id`) — hoje sempre a
  mesma psicóloga (`role = 'psicologa'`), preenchido por default/trigger.
- RLS futuro: trocar `using(true)` (permissivo total) por
  `using(professional_id = auth.uid() or role_da_clinica_permite)` quando
  houver mais de um profissional de fato.

Enquanto for uma única psicóloga, esses campos ficam com um único valor
constante — o objetivo é só evitar migração estrutural (adicionar coluna a
tabela com dados reais, reescrever RLS) quando o multi-profissional virar
realidade.

## 7. Auditoria

**Implementado.** `audit_log` (schema final):

```
audit_log
  id
  user_id          -- quem (supabase.auth.getUser() no momento da escrita)
  created_at       -- quando
  action           text   -- 'criacao' | 'atualizacao' | 'exclusao_logica' | 'restauracao'
  table_name
  record_id
  old_value        jsonb  -- estado anterior (linha completa antes da mutação, quando aplicável)
  new_value        jsonb  -- estado novo (campos alterados, ou linha completa em criação)
  reason           text   -- motivo, quando informado (ex.: cascata automática, motivo de cancelamento)
```

Recurso **transversal**: `src/lib/supabase/audit.ts` exporta `logAudit(...)`,
usável por qualquer módulo (não é exclusivo de Financeiro/Agenda). Hoje
instrumentado nas escritas de `appointments`/`transactions` (criação,
atualização, exclusão lógica, inclusive a cascata de `deleteTransaction`).
Falha ao registrar auditoria nunca bloqueia a operação principal (só loga no
console) — é um efeito colateral best-effort, não uma trava.

**Ainda não instrumentado:** Pacientes e Kanban (fora do escopo desta
sequência). "Restauração" existe como valor de `action` possível, mas
nenhuma função ainda a produz (não há UI de restauração — ver §9).

## 8. Sequência de implementação combinada

1. ~~Modelar e documentar~~ ← este documento
2. ~~Guards de transição de estado~~ ← `isSessionActive` em `ClinicaApp.tsx` (débito técnico registrado no §9)
3. ~~Corrigir cálculo de consumo de pacote~~ ← `TransactionDetailModal` agora conta só sessões `status = Concluído`; sessões vinculadas que saíram desse estado continuam visíveis (com badge do status atual) mas não contam
4. ~~Ação "Marcar falta"~~ ← `canMarcarFalta`/`sessionDateTimeHasPassed` em `ClinicaApp.tsx`; guard exige status ativo + data/horário já passados, permite correção retroativa. Cobrança por falta continua fora de escopo (item 7)
5. ~~Soft delete~~ ← coluna `deleted_at` em `appointments`/`transactions`; filtro centralizado em `clinica.ts` (não RLS); cascata de desvínculo em `deleteTransaction`. **Migração `20260728000000_soft_delete_appointments_transactions.sql` ainda precisa ser rodada pelo usuário**
6. ~~Auditoria~~ ← `src/lib/supabase/audit.ts` (`logAudit`, transversal — qualquer módulo usa), schema estendido (`old_value`/`new_value`/`reason`), instrumentado em todas as escritas de `appointments`/`transactions`, inclusive a cascata de `deleteTransaction`
6.1. ~~Identidade de paciente por `patientId` de ponta a ponta~~ ← P1.1–P1.5 (recorrência, Pacientes, Financeiro, `SelectInput`, navegação "Ver paciente")
6.2. ~~Consistência do vínculo financeiro~~ ← P1.6 (confirmação em cancelar/reagendar, §4) e P1.7 (guard de over-consumo de pacote, §3)
7. Só depois: automatizar regras financeiras — **revisado**: não começa pelo motor de políticas configurável do §3 (adiado sem gatilho ativo); primeiro passo seria regra fixa no código, se/quando virar prioridade

## 9. Débito técnico planejado

Regras de negócio do domínio implementadas **só no frontend** por ora — a
integridade não deve depender só da UI a longo prazo. Toda vez que uma regra
nova entrar só no client, ela é registrada aqui, com destino futuro: camada
de domínio/serviço de aplicação, com validação espelhada no
backend/banco/trigger quando a arquitetura permitir. **RLS nunca é o
destino dessas regras** — RLS fica responsável só por autorização, escopo de
acesso e segurança dos dados; regras de negócio complexas (transições de
estado, políticas, cálculos) nunca vão pro RLS, pois isso dificulta
manutenção, testes e evolução da regra.

| Regra | Onde está hoje | Destino futuro |
|---|---|---|
| Guards de transição de estado (§2) — `isSessionActive`, checagens em `handleIniciar`/`handleConfirmar`/`handleReagendar`/`handleDesmarcar` | `src/components/clinica/ClinicaApp.tsx` (client, React) | Implementar validações na camada de domínio/aplicação, garantindo que mudanças de estado respeitem as invariantes do negócio. **RLS não entra nessa equação** — fica responsável só por autorização, escopo de acesso e segurança dos dados; regras de negócio complexas (como transições válidas entre estados) nunca vão pro RLS, pois isso dificulta manutenção, testes e evolução da regra |
| Filtro de soft delete (`deleted_at is null`) | `src/lib/supabase/clinica.ts` — `activeAppointmentsQuery`/`activeTransactionsQuery`, únicos pontos de leitura permitidos | Decisão explícita do usuário: **não** vira RLS (RLS fica só autorização). Quando existir camada de repository/domain service, migra pra lá — continua fora do RLS |
| Cascata de exclusão de transação (desvincular sessões antes de soft-deletar) | `deleteTransaction` em `src/lib/supabase/clinica.ts` | Candidata a virar regra de domínio centralizada ou trigger no banco quando essa camada existir |
| Operações multi-entidade não são atômicas (ex.: `deleteTransaction` faz duas escritas separadas — desvincular sessões, depois soft-delete da transação; se a segunda falhar após a primeira suceder, o sistema fica num estado intermediário) | Qualquer função em `clinica.ts` que escreve em mais de uma tabela | Quando a arquitetura permitir, executar como transação real de banco (ex.: função Postgres/RPC com rollback automático), garantindo que a operação lógica seja tudo-ou-nada. Não implementar antecipadamente |
| Guard financeiro de exclusão (P0.1) é só frontend — `SessionActionModal` checa `transactionId` antes de excluir, mas uma chamada direta à API ainda contornaria | `ClinicaApp.tsx` (`SessionActionModal`) | Mesmo destino do guard de transição de estado acima — camada de domínio + espelhamento no banco |
| ~~Exclusão de transação em Financeiro sem confirmação~~ (P1.3 concluído) | `Financeiro`/`TransactionDetailModal` em `ClinicaApp.tsx` — `linkedSessionsFor()`, tela `confirmarExcluir` | Resolvido: confirmação obrigatória quando há sessões vinculadas, reaproveitando o único fluxo de `TransactionDetailModal` |
| UX: "Excluir recorrência" clicado a partir de uma sessão de histórico (Concluída/Cancelada/etc.) não remove essa sessão (correto), mas pode surpreender quem espera que ela suma também | `ClinicaApp.tsx` (`SessionActionModal`) | Mensagem mais explícita ou desabilitar a ação nesse contexto — avaliar em rodada de UX |
| `patientId` + horário + dia da semana é heurística estrutural pra identificar uma série, não uma identidade de série de verdade | `sameRecurrenceSeries()` em `ClinicaApp.tsx` | Introduzir `seriesId`/`recurrenceGroupId` persistido no banco — schema novo, fora de escopo até virar necessidade real |
| ~~Matching por nome de paciente fora do fluxo de recorrência~~ (P1.2 concluído) | `ClinicaApp.tsx` — `PatientProfile.patientSessions`/`.responsavel`, `TransactionModal.availableSessions`, `addTransaction`, `patientValue` em `Agenda` | Resolvido via `patientId`/`Guardian.patientId` em todos esses pontos |
| ~~`SelectInput` de paciente usava o nome como valor do `<select>`~~ (P1.4 concluído) | `SelectInput`, `NewEventModal`, `TransactionModal` em `ClinicaApp.tsx` — `patientOptionLabel()` | Resolvido: value é sempre `patientId`; label mostra sufixo de desambiguação (nascimento/e-mail/data de cadastro) só quando há homônimas |
| ~~Navegação "Ver paciente" por nome, não por `patientId`~~ (P1.5 concluído) | `SessionActionModal`, `Agenda` (só tipo), shell (`goToPatient`/`openPatientId`), `Pacientes` — `openPatientId`/`lastHandledId` | Resolvido: `patientId` transportado de ponta a ponta; `.find(p => p.name === ...)` eliminado por completo, sem substituto — a atribuição passou a ser direta |
| ~~Padrão visual de confirmação (caixa `AlertCircle` + `GoldButton` + `GhostButton`) duplicado 8 vezes~~ (P1.11 concluído) | `ClinicaApp.tsx` — `SessionActionModal`, `TransactionDetailModal` | Resolvido: extraído componente presentacional `ConfirmScreen`, sem alterar nenhuma regra de negócio, estado, handler ou texto |
| ~~Transaction sem transição pós-criação além de `markReceived`~~ (P1.8 concluído) | `TransactionDetailModal`, `clinica.ts` — `updateTransactionStatus()`, `isTransactionTerminal()` | Resolvido: `Pendente → Cancelado` e `Recebido → Reembolsado` implementadas; `Cancelado`/`Reembolsado` terminais, sem novo vínculo de sessão aceito |
| ~~`Reembolsado` ausente dos totais do Dashboard do Financeiro~~ (P1.9 concluído) | `Financeiro` em `ClinicaApp.tsx` — indicador `reembolsado`, 4ª linha na legenda | Resolvido: mesma soma mensal de `cancelado`; `recebido` não mudou de fórmula (já é líquido); Donut permanece sem fatia nova |
| ~~`Inicio.receitaMes` sem filtro de `type`, somava despesas pagas como receita~~ (P1.10 concluído) | `Inicio` em `ClinicaApp.tsx` — [:429](../src/components/clinica/ClinicaApp.tsx:429) | Resolvido: `f.type !== "despesa"` adicionado ao filtro, alinhado exatamente à fórmula de `Financeiro.recebido` |

### P0 — Exclusão segura de sessões e recorrências (concluído)

`activeSeriesSessions()` como única fonte da verdade pra sessões ativas de uma
série; exclusão de recorrência limitada a Agendado/Confirmado; confirmação
obrigatória em exclusão individual com vínculo financeiro; comportamento
preservado quando não há vínculo. Validado por testes de lógica e por testes
de UI reais (harness temporário com dados sintéticos, removido após o uso).
Nenhum bloqueio pro P1. Riscos remanescentes: as três linhas acima na tabela
de débitos.

### P1.1 — Identificação de recorrência por patientId (concluído)

Substituído matching por nome (`a.patient === session.patient`) por `patientId`
em `sameRecurrenceSeries()` (nova função, extraída de dentro de
`activeSeriesSessions()`), `handleReagendar` (elimina duplicação, reutiliza
`sameRecurrenceSeries` em vez do filtro inline que existia) e `previousSession`.
Nenhuma mudança de schema, nenhuma migração, nenhuma mudança funcional além do
critério de matching — comportamento de `activeSeriesSessions()` (incluindo
filtro de status ativo) preservado exatamente como estava; `handleReagendar`
continua sem filtrar por status (igual ao comportamento anterior).

Validado por testes de UI reais com dois pacientes de mesmo nome e patientId
diferente (série corretamente isolada nos dois sentidos — excluir e
reagendar) e uma sessão com nome divergente do resto da série (corretamente
incluída no agrupamento e no reagendamento, provando que renomear um
paciente não quebra mais a identificação da série).

### P1.2 — patientId nos pontos restantes: Pacientes, Financeiro (concluído)

Substituído matching por nome por `patientId` em: `PatientProfile.patientSessions`
(sessões do paciente), `PatientProfile.responsavel` (via `Guardian.patientId`,
já existia no schema), `TransactionModal.availableSessions` (checklist de
vínculo — agora deriva `selectedPatientId` a partir do nome selecionado, uma
vez só, e reusa em vez de comparar por nome), `addTransaction` (recebe
`patientId` direto de `TransactionModal` em vez de re-resolver via
fuzzy-match em `tx.label` — elimina essa resolução redundante por completo,
não só corrige) e `patientValue` em `Agenda` (resolvia o valor padrão da
sessão, usado no formulário de desmarcar, por nome — mesma classe de risco,
correção localizada, incluída no P1.2 por decisão explícita do usuário).

Dois pontos novos encontrados durante a revisão (não estavam no mapeamento
original) — relatados e aprovados antes de alterar. Decisão final do
usuário: **`patientValue` entrou no P1.2** (correção localizada, mesma
classe do item A); **a cadeia de navegação "Ver paciente" NÃO entrou** —
foi implementada, testada e depois **revertida a pedido explícito**, porque
mudar assinatura de prop e tipo de estado em 4 pontos encadeados
(`SessionActionModal` → `Agenda` → estado do shell → `Pacientes`)
caracteriza escopo maior que os demais itens do P1.2 (cada um deles trocou
só o critério de comparação num ponto isolado, sem tocar assinatura de
prop). Registrada como débito separado no §9, com problema, impacto e
motivo de ficar fora — ver tabela acima.

Nenhuma mudança de schema, nenhuma migração, nenhum conceito novo de
domínio. `NewEventModal`/`TransactionModal`'s `SelectInput` de paciente
continua baseado em nome (limitação do HTML nativo) — registrado como débito
separado, fora do escopo por exigir mudança maior que "menor alteração
possível".

Validado por testes de UI reais com dois pacientes homônimas (`patientId`
diferente, mesmo nome), duas vezes — antes e depois de reverter a
navegação: criação de transação (checklist de vínculo mostrou só a sessão
da paciente certa), transação criada com `patientId` correto, vínculo de
sessão preservando isolamento, perfil de cada paciente (valor, responsável,
primeira sessão, contagem — todos corretos e isolados nos dois sentidos).
Navegação "Ver paciente" testada depois da reversão e confirmada com o
comportamento original restaurado (abre a primeira paciente com aquele
nome, ambiguidade conhecida e agora documentada — não é regressão nova).

### P1.3 — Confirmação de exclusão de transação com sessões vinculadas (concluído)

Mapeados os dois únicos caminhos de exclusão de transação — ícone de lixeira
na linha de `Financeiro` e botão "Excluir" dentro de `TransactionDetailModal`
— ambos já roteados pra uma única função (`Financeiro.remove`). Não existia
componente de confirmação reutilizável a partir do P0: o padrão do P0.1
(caixa `AlertCircle` + `GoldButton` vermelho + `GhostButton`) está duplicado
inline dentro de `SessionActionModal`, não extraído.

Extraído `linkedSessionsFor(agendamentos, transactionId)` (helper puro, logo
acima de `activeSeriesSessions`) como única fonte da verdade pra "quais
sessões estão vinculadas a esta transação" — reutilizado tanto pela lista de
sessões vinculadas em `TransactionDetailModal` (retrofit do filtro inline que
já existia) quanto pela checagem que decide se a confirmação deve aparecer.

`TransactionDetailModal` ganhou uma segunda tela interna (`screen: "detalhe" |
"confirmarExcluir"`, mesmo padrão de máquina de estados do `SessionActionModal`)
e um prop opcional `startAtConfirmarExcluir`. Clicar "Excluir" só pula direto
pra tela de confirmação se `linkedSessionsFor(...).length > 0`; sem sessão
vinculada, exclui direto (comportamento preservado). A mensagem de
confirmação **não reaproveita o texto do P0.1** — ao contrário da exclusão de
sessão (que deixa o vínculo órfão), excluir uma transação já desvincula as
sessões automaticamente (cascata existente em `deleteTransaction`), então o
texto é: "Esta transação possui N sessão(ões) vinculada(s). Excluir vai
desvincular essa(s) sessão(ões) automaticamente[, e remover o registro do
pacote, quando `packageSize` != null]."

Decisão de design (diretriz explícita do usuário): a lixeira da linha em
`Financeiro`, quando a transação tem sessões vinculadas, **não abre uma
confirmação paralela** — ela abre o mesmo `TransactionDetailModal` já direto
na tela `confirmarExcluir` (`setDetailTx(t); setDetailStartAtConfirmarExcluir(true)`),
reaproveitando o único fluxo de decisão em vez de duplicar a UI de
confirmação. Sem sessão vinculada, a lixeira continua excluindo direto, sem
abrir modal nenhum.

Nenhuma mudança em `deleteTransaction`, schema, migração, auditoria ou nas
regras do P0 (`SessionActionModal` não foi tocado — confirmado por diff,
sem nenhuma linha alterada nessa função).

Validado por testes de UI reais (harness temporário renderizando só
`Financeiro`, com três transações sintéticas: sem vínculo, com 1 sessão
vinculada, e com pacote de 4 vagas e 2 sessões vinculadas — removido após o
uso): exclusão sem vínculo continua direta pelos dois caminhos; exclusão com
vínculo mostra a confirmação pelos dois caminhos (lixeira da lista e botão
dentro do modal), com a mensagem certa em cada caso (incluindo a menção ao
pacote); "Cancelar" retorna à tela normal do modal sem excluir nada;
"Excluir mesmo assim" exclui corretamente e fecha o modal.

### P1.4 — `SelectInput` de paciente por `patientId`, com desambiguação de homônimas (concluído)

Fechado o último ponto do sistema onde o **nome** de paciente ainda era usado
como identidade de fato (não só exibição): os dois `<select>` de paciente
(`NewEventModal` e `TransactionModal`), que usavam `patients.map(p => p.name)`
como `options` e resolviam `patientId` só no momento de salvar via
`patients.find(p => p.name === patientName)` — sempre a primeira paciente
daquele nome, nunca necessariamente a selecionada de fato quando havia
homônimas.

`SelectInput` ganhou um tipo de opção aditivo — `SelectOption = string |
{ value: string; label: string }` — retrocompatível com as outras 12 chamadas
existentes (horário, modalidade, recorrência, categoria, contexto, status,
método, gênero, frequência, abordagem), que continuam passando `string[]`
sem nenhuma mudança. Só os 2 `<select>` de paciente passam a fornecer
`{ value: p.id, label: ... }`.

`NewEventModal` e `TransactionModal` trocaram o estado `patientName: string`
por `patientId: string | null`, eliminando de vez a resolução por nome —
`handleSave` usa `patientId` direto, sem `.find()`. Em `TransactionModal`,
onde o nome ainda é usado como **texto de exibição** (label/nota padrão da
transação, mensagem "Nenhuma sessão concluída de X"), foi derivado
`selectedPatientName = patients.find(p => p.id === patientId)?.name ?? ""` —
nome nunca mais é identidade, só dado de exibição.

**Desambiguação mínima (requisito adicional do usuário):** `patientOptionLabel(patient,
patients)` — novo helper puro, logo acima de `generateTimeOptions` — só
adiciona um sufixo ao `label` da opção quando existem duas ou mais pacientes
com o nome exatamente igual; o `value` da opção continua sendo `patientId`
em qualquer caso, e o nome sozinho (sem sufixo) é preservado quando não há
homônima. O sufixo usa só dado já existente no cadastro, em cascata (nenhum
campo novo, nenhuma migração): data de nascimento (`nasc. DD/MM/AAAA`) → se
ausente, e-mail → se ausente, data de cadastro (`cadastrada em DD/MM/AAAA`,
sempre presente). Essa lógica fica restrita aos dois `<select>` de paciente —
não afeta nenhum outro uso de `SelectInput`.

Nenhuma mudança de schema, migração, ou em qualquer outro fluxo fora desses
dois modais.

Validado por testes de UI reais (harness temporário com `NewEventModal` e
`TransactionModal` renderizados lado a lado, 7 pacientes sintéticos cobrindo
os 3 níveis de fallback do sufixo — 2 "Ana Silva" com nascimento, 2 "Bruno
Costa" sem nascimento mas com e-mail, 2 "Carla Dias" sem nascimento nem
e-mail, e 1 "Daniela Reis" sem homônima — removido após o uso): as opções do
`<select>` mostraram o sufixo certo em cada caso (nível de fallback correto)
e nome puro pra quem não tem homônima; selecionar a **segunda** ocorrência de
cada nome homônimo e salvar produziu o `patientId` correto (não sempre o
primeiro — o bug que esse item corrige); em `TransactionModal`, o label/nota
padrão da transação usou o nome puro (sem o sufixo de desambiguação, que é
só de exibição no `<select>`); os botões "Criar"/"Registrar" preservaram o
estado desabilitado/habilitado de antes; os outros 12 `SelectInput` (horário,
modalidade, recorrência, categoria, contexto, status, método) renderizaram
idênticos, sem nenhuma mudança visual ou funcional; nenhum warning novo de
key duplicada no console.

### P1.5 — Navegação "Ver paciente" por `patientId` (concluído)

Fechada a última resolução de identidade por nome em todo o arquivo — a
cadeia de 4 pontos `SessionActionModal` → `Agenda` → shell → `Pacientes`
transportava `session.patient` (nome) de ponta a ponta, resolvido só no
destino via `patients.find(p => p.name === openPatientName)`. Achado durante
o levantamento: `session.patient` nunca é texto independente — é sempre
derivado de `patientId` no mapeamento servidor (`mapAppointmentRow` em
`clinica.ts`, via join `patients(name)`), com fallback `"—"` só quando
`patient_id` é `null`. Ou seja, carregar `patientId` em vez de nome é
estritamente equivalente ou melhor, nunca pior.

Mudança: `onNavigateToPatient` (em `SessionActionModal` e `Agenda`, esta só
no tipo — é passthrough puro) passou a receber `patientId: string | null`;
os dois botões "Ver paciente" chamam `onNavigateToPatient(session.patientId)`
em vez de `(session.patient)`. No shell, `openPatientName`/`setOpenPatientName`
viraram `openPatientId`/`setOpenPatientId`; `goToPatient(name)` virou
`goToPatient(patientId)`. Em `Pacientes`, `openPatientName`/
`onConsumeOpenPatientName` viraram `openPatientId`/`onConsumeOpenPatientId`,
e a resolução por nome foi **eliminada por completo, sem substituto** — a
sincronização de estado durante o render passou de
`const found = patients.find(...); if (found) setOpenId(found.id)` pra uma
atribuição direta, `setOpenId(openPatientId)` (simplificação, não só
correção — mesmo padrão de P1.2/P1.4).

Nenhuma mudança de schema, migração, URL/roteamento (a navegação entre telas
sempre foi só estado React local, `active`, sem `router.push`/histórico do
navegador envolvido) ou em qualquer outro fluxo fora desses 4 pontos.

Validado por testes de UI reais (harness temporário renderizando `Agenda` e
`Pacientes` juntos com a mesma alternância de tela do shell real, 3 pacientes
sintéticos — 2 "Ana Silva" homônimas com `patientId` diferente, 1 "Bruno
Costa" sem homônima — e 4 sessões, incluindo uma com `patientId: null` —
removido após o uso): "Ver paciente" na primeira e na segunda "Ana Silva"
abriu o perfil certo em cada caso (o bug que este item corrige); paciente sem
homônima manteve o comportamento idêntico; reabrir o mesmo paciente uma
segunda vez seguida (Agenda → Pacientes → Agenda → mesmo paciente de novo)
funcionou normalmente, validando que `lastHandledId` não bloqueia essa
navegação; busca manual dentro de `Pacientes` continuou funcionando depois
da navegação vinda da Agenda; sessão com `patientId: null` navegou pra
Pacientes sem abrir nenhum perfil (nem quebrar), comportamento idêntico ao
anterior (que já não conseguia resolver por nome nesse caso, já que o nome
cai pro placeholder `"—"`). Confirmado por grep: zero ocorrências restantes
de `patients.find(p => p.name === ...)` usadas como identidade em todo o
arquivo.

**Revisão técnica final (pós-fechamento), dois pontos investigados a pedido do usuário:**

1. **Guard `lastHandledId` após navegação manual intermediária** — a nota
   anterior deste documento especulava que reabrir Paciente A pela Agenda,
   depois de abrir manualmente Paciente B pela busca dentro de `Pacientes`,
   poderia falhar em reabrir A corretamente (guard "preso" em A). **Reproduzido
   e confirmado falso.** `Pacientes` é montada num único slot de filho que
   troca de TIPO conforme `active` muda (`screens[active]`, [ClinicaApp.tsx:2382-2400](../src/components/clinica/ClinicaApp.tsx:2382)) — Agenda ↔ Pacientes ↔
   outras telas alternam no mesmo slot, e a reconciliação do React desmonta
   completamente o componente sempre que o tipo nesse slot muda. Isso significa
   que `openId`/`lastHandledId`/`q` são resetados do zero toda vez que a tela
   sai de "Pacientes" e volta — o guard nunca carrega estado "velho" de uma
   visita anterior. Reproduzido passo a passo (Abrir A pela Agenda → abrir B
   manualmente na lista → voltar pra Agenda → "Ver paciente" em A de novo):
   o perfil de A abre corretamente na segunda vez. **Classificação: não é bug
   — nem pré-existente nem regressão introduzida pelo P1.5.** A nota anterior
   foi uma suposição não verificada e está corrigida aqui.
2. **Warning "Cannot update a component while rendering a different
   component"** — origem exata: `onConsumeOpenPatientId` (callback que seta o
   estado do componente-pai, `setOpenPatientId(null)`) é chamado de dentro do
   corpo de render de `Pacientes`, não num efeito/handler — atualização de
   estado de um componente diferente durante o render de outro, o que o React
   sinaliza mesmo quando não causa problema visível. Confirmado que essa
   chamada está na mesma posição estrutural, com o mesmo timing, tanto na
   versão por nome (`onConsumeOpenPatientName`, testada com o harness
   `FullTestHarness` de uma rodada anterior a este item) quanto na versão por
   id (`onConsumeOpenPatientId`) — o warning apareceu de forma idêntica nos
   dois. **Classificação: pré-existente, não é regressão do P1.5, não é falso
   positivo** (é uma chamada real de setState de componente-pai durante render
   de filho) — mas inofensivo na prática aqui, já que `onConsumeOpenPatientId`
   só zera um valor que, uma vez consumido, não realimenta o ciclo.

**Conclusão: P1.5 encerrado sem ressalvas.** Nenhuma regressão funcional
encontrada nos dois pontos investigados.

### P1.6 — Confirmação de vínculo financeiro em cancelar/reagendar (concluído)

Mapeado precisamente `handleDesmarcar`/`handleReagendar`: nenhum dos dois
lia `session.transactionId` antes de agir — diferente do padrão já usado
pra excluir (P0.1). Cancelar/reagendar uma sessão com vínculo deixava esse
vínculo órfão silenciosamente; "manter cobrança" ao desmarcar criava uma
transação nova e estruturalmente desconectada da transação já vinculada
(sem religar `transactionId`, só compartilhando `patientId`).

Reaproveitado o padrão de confirmação já validado no P0.1: no menu do
`SessionActionModal`, os botões "Reagendar" e "Desmarcar com motivo" passam
a checar `session.transactionId` antes de decidir o destino — sem vínculo,
comportamento idêntico ao anterior (direto pro formulário); com vínculo,
uma tela intermediária (`confirmarReagendarComVinculo`/
`confirmarDesmarcarComVinculo`) explica que o vínculo existente não muda
automaticamente, antes de deixar continuar pro formulário já existente.
Dentro de `DesmarcarForm`, um aviso contextual adicional aparece só quando
`hasVinculo && manterCobranca === "sim"`, reforçando que a nova cobrança
será independente da transação já vinculada.

`handleDesmarcar`/`handleReagendar` **não foram alterados** — confirmado
por diff, zero linhas mudadas nessas funções. Toda a correção é de UI
(gate + aviso), não de dado: nenhuma alteração automática de `transactionId`
foi introduzida, consistente com a decisão de não criar Pendência nem um
predicado de "vínculo ativo" (§4) — a checagem usada é a mesma crua do
P0.1, `transactionId != null`.

Validado por testes de UI reais (harness temporário com `Agenda`, 3 sessões
sintéticas — sem vínculo, com vínculo pra reagendar, com vínculo pra
desmarcar — removido após o uso): sessão sem vínculo seguiu direto nos dois
fluxos, sem tela extra; sessão com vínculo mostrou a confirmação nos dois
fluxos, "Cancelar" voltou ao menu sem alterar nada, "Continuar" abriu o
formulário normalmente; reagendar completou com o mesmo efeito de dados de
sempre (sessão original → "Reagendada"); desmarcar com "Sim, manter
cobrança" mostrou o aviso contextual (e não mostrou com "Não"), e a
transição pra "Cancelado" ocorreu normalmente; `confirmarExcluirUma` (P0.1)
testada e confirmada inalterada.

### P1.7 — Guard de over-consumo de pacote (concluído)

Mapeado o único caminho real de vínculo que pode causar over-consumo:
`TransactionDetailModal`'s botão "Vincular", em "Sessões disponíveis para
vincular" → `onLink` → `linkSession`. O checklist de `TransactionModal` na
criação só aparece quando `context === "Sessão avulsa"` e descarta
`linkedSessionIds` pra qualquer outro contexto — uma transação de pacote
(`context === "Pacote / mensalidade"`) nunca nasce com sessão vinculada,
então não pode causar over-consumo nesse ponto.

**Regra implementada:** vincular uma sessão que faria o consumo ultrapassar
`packageSize` exige confirmação explícita antes de chamar `onLink`; sem
`packageSize`, ou com capacidade disponível, o vínculo continua direto,
sem mudança de comportamento. A confirmação é uma exceção consciente, não
um bloqueio absoluto — a psicóloga pode vincular mesmo assim (ex.: sessão
extra combinada informalmente). Sessões disponíveis continuam listadas
mesmo com o pacote esgotado — nada é escondido.

**A regra é expressa por sessão** (`linkingWouldExceedCapacity(session)`),
não como reuso cru de `esgotado` — responde "vincular *esta* sessão
ultrapassaria a capacidade?", considerando se a sessão em questão de fato
soma a `consumido` (`status === "Concluído"`). Hoje os dois resultados
coincidem, porque `availableSessions` já filtra só sessões Concluídas, mas
a regra continua correta se essa premissa mudar no futuro.

`consumido`, `restante`, `esgotado`, `onLink`, `linkSession` **não foram
alterados**. Nenhuma mudança de schema, migração, auditoria, ou nos fluxos
já validados de P0/P1. Não foi extraído um componente de confirmação
compartilhado — mesma decisão de manter o diff isolado usada em P1.3/P1.6;
a duplicação do padrão visual (agora 6 ocorrências — ver §9) segue
registrada como débito de refactor separado.

Validado por testes de UI reais (harness temporário renderizando
`Financeiro`, 3 transações sintéticas — sem pacote, pacote com vaga, pacote
no limite — removido após o uso): transação sem pacote vinculou direto;
pacote com vaga (1 de 2) vinculou direto; pacote no limite (2 de 2) mostrou
a confirmação com a mensagem esperada; "Cancelar" não alterou nada;
"Vincular mesmo assim" vinculou corretamente (consumo foi de 2 pra 3,
refletido certo); `confirmarExcluir` (P1.3) testado depois do vínculo
extra e confirmado intacto, contando as 3 sessões vinculadas corretamente.

### P1.8 — Máquina de estados mínima de `Transaction` (concluído)

Implementadas as duas únicas transições aprovadas na análise de domínio
(§3): `Pendente → Cancelado` e `Recebido → Reembolsado`. `Pendente →
Reembolsado` e `Recebido → Cancelado` **não têm affordance na UI** — não
existe botão pra elas em nenhum estado, por decisão de domínio (não fazem
sentido contábil: reembolso pressupõe recebimento prévio; "cancelar" um
valor já recebido não descreve o evento real). `Cancelado`/`Reembolsado`
são terminais — nenhum botão de transição aparece a partir deles.

Nova função `updateTransactionStatus(id, status)` em `clinica.ts`,
adicionada **ao lado** de `markTransactionReceived` (não a substitui, não a
modifica) — mesmo formato de auditoria (`logAudit` com old/new value).

Na UI, os botões "Cancelar cobrança" (só quando `Pendente`) e "Marcar como
reembolsado" (só quando `Recebido`) vivem dentro de `TransactionDetailModal`,
não na linha da tabela de `Financeiro` — mesmo padrão de "unificar
direto-ou-confirmação num único clique" já usado pro botão "Excluir" (P1.3):
se a transação tem ao menos 1 sessão `Concluído` vinculada, abre uma tela de
confirmação (`confirmarCancelar`/`confirmarReembolsar`, mesmo padrão visual
já usado); sem sessão `Concluído` vinculada, transição direta. A mensagem de
confirmação é explícita sobre o que **não** muda: "as sessões continuam
válidas e o consumo do pacote (se houver) permanece exatamente como está" —
nenhuma menção a Pendência (conceito descartado) ou a qualquer alteração
automática de vínculo.

Novo helper `isTransactionTerminal(status)` (ao lado de `isSessionActive`,
mesmo padrão) usado em dois lugares: (1) `TransactionDetailModal` esconde a
seção "Sessões disponíveis para vincular" inteira quando a transação é
terminal — nenhuma affordance de vínculo novo; (2) `linkSession` (em
`Financeiro`) ganhou um guard defensivo que recusa silenciosamente vincular
numa transação terminal, mesmo que a chamada viesse de outro lugar no
futuro — defesa em profundidade, não só esconder o botão.

`consumido`, `restante`, `esgotado`, `onLink`, `linkSession` (lógica de
vínculo em si), `deleteTransaction`, auditoria existente e schema **não
foram alterados**. Nenhum novo conceito de domínio (sem Pendência, sem
Vínculo Ativo, sem entidade Pacote, sem motor de políticas). O tratamento
de `Reembolsado` nos totais do Dashboard **não foi alterado nesta etapa** —
registrado como item separado de UX/relatório em §3, sem bloquear esta
máquina de estados.

Validado por testes de UI reais (harness temporário renderizando
`Financeiro`, 7 transações sintéticas cobrindo Pendente/Recebido com e sem
sessão vinculada, Cancelado/Reembolsado terminais, e um pacote já esgotado
— removido após o uso): Pendente sem vínculo → cancelar direto; Pendente
com sessão `Concluído` vinculada → confirmação, "Voltar" preserva o estado,
confirmar altera; Recebido sem vínculo → reembolsar direto; Recebido com
sessão vinculada → mesmo padrão de confirmação; nenhum botão "Marcar como
reembolsado" apareceu numa transação Pendente, nem "Cancelar cobrança" numa
Recebida; transações já Cancelada/Reembolsada não mostraram nenhum botão de
transição nem a seção "Sessões disponíveis para vincular", mesmo com
sessões elegíveis do mesmo paciente existindo; reabrir uma transação depois
da transição confirmou vínculo e `consumido`/`restante` idênticos a antes
(1 de 3 sessões usadas, 2 restantes, sem mudança); `confirmarExcluir` (P1.3)
e `confirmarVincular` (P1.7) testados na sequência e confirmados intactos.

### P1.9 — `Reembolsado` no Dashboard financeiro (concluído)

Implementação mínima, exatamente conforme decidido: `reembolsado` calculado
no mesmo padrão de `cancelado` (`monthTx.filter(isReceita && status ===
"Reembolsado").reduce(value)`), e uma 4ª linha na legenda do card de resumo,
reaproveitando a cor já usada no badge (`T.muted`, mesma de `financeTone`).
Nenhum helper ou componente novo criado.

Decisões fechadas mantidas à risca: `recebido` não mudou de fórmula (já é
o valor "líquido" correto — uma transação `Reembolsado` já sai da soma de
`recebido` sozinha, por já não satisfazer `status === "Recebido"`, então
não existe dupla dedução); `Donut` não ganhou fatia nova (mesmo tratamento
que `Cancelado`, que também só existe na legenda); nenhum indicador de
valor bruto histórico foi criado; `despesasPagas`/`despesasPendentes` e
`Inicio.receitaMes` não foram tocados (o segundo registrado como débito
separado em §9); tabela, filtro, badge e CSV inalterados (já incluíam
Reembolsado corretamente).

Validado por testes de UI reais (harness temporário renderizando
`Financeiro`, 3 transações sintéticas do mês corrente — Recebido R$500,
Pendente R$300, Cancelado R$200 — removido após o uso): estado inicial
mostrou `Recebido — R$500`, `Reembolsado — R$0` (nova linha, presente desde
o início); transicionar a transação Recebida pra Reembolsado (P1.8) fez
`Recebido` cair pra R$0 e `Reembolsado` subir pra R$500, automaticamente,
sem código novo de dedução; `A receber`/`Cancelado` permaneceram R$300/R$200
inalterados; "Meta do mês" refletiu a queda de `recebido` corretamente, sem
quebrar; filtro "Reembolsado" mostrou só a transação certa ("1 lançamentos
· Reembolsado"); nenhum erro no console.

### P1.10 — Correção de `Inicio.receitaMes` (concluído)

Diagnóstico corrigiu uma imprecisão da nota registrada no P1.9: o débito
não era "mesma omissão de Reembolsado" — `Reembolsado` já estava excluído
corretamente (`status === "Recebido"` já não o inclui). O bug real, anterior
ao P1.8/P1.9 e só percebido agora por comparação direta com `recebido`, era
a ausência de filtro por `type`: `receitaMes` somava qualquer transação
`status === "Recebido"` no mês, **incluindo despesas pagas** — inflando "Receita
do mês" com dinheiro que na verdade saiu, não entrou. Confirmado por grep
que só existem essas duas somas de "Recebido" por valor em todo o arquivo —
nenhuma terceira tela duplicava a lógica.

Correção de uma linha: `f.type !== "despesa"` adicionado ao filtro já
existente ([:429](../src/components/clinica/ClinicaApp.tsx:429)), replicando
`isReceita` inline (sem importar o helper de `Financeiro`, que é local a
esse componente — decisão explícita de não criar helper compartilhado).
`status === "Recebido"` e `monthPrefix` inalterados. `Financeiro.recebido`,
`pendentesFin` e o resto de `stats` não foram tocados.

Achado adicional registrado, fora do escopo desta correção: `pendentesFin`
(contagem da card "Pendências") também não filtra por `type` — mas é uma
contagem, não uma soma monetária, então mistura receita+despesa pendentes
sem produzir um valor em R$ incorreto (pode ser design intencional, não
necessariamente um bug). Não avaliado nem alterado aqui.

Validado por testes de UI reais (harness temporário renderizando `Inicio` e
`Financeiro` lado a lado, alternando por um estado local — removido após o
uso), 4 transações sintéticas no mesmo mês corrente exceto uma: receita
Recebida R$500, despesa "Recebido" (paga) R$200, receita Reembolsada R$300,
e uma receita Recebida de um mês muito anterior (2020) R$999. "Receita do
mês" mostrou exatamente R$500 — confirmando que a despesa, o reembolso e o
mês anterior foram todos corretamente excluídos; ao clicar no card, a
navegação pra Financeiro continuou funcionando (`onNav("financeiro")`);
`Financeiro.recebido` mostrou os mesmos R$500, batendo exatamente com
"Receita do mês"; `despesasPagas` (R$200) e `Reembolsado` (R$300) apareceram
corretamente nos indicadores próprios do Financeiro, sem interferência;
nenhum erro no console.

### P1.11 — Refactor do padrão de confirmação duplicado (concluído)

**Manutenção estrutural — não altera nenhuma decisão de domínio.** As 8
telas de confirmação (caixa `AlertCircle` + botão dourado/vermelho +
"Cancelar"/"Voltar") documentadas como débito desde P1.3 foram extraídas
para um único componente presentacional `ConfirmScreen`
([:180](../src/components/clinica/ClinicaApp.tsx:180) aprox., logo após
`Modal`). API: `children`, `onConfirm`, `onCancel`, `confirmLabel`,
`cancelLabel?` (default `"Cancelar"`), `icon?`, `destructive?` (default
`true`). O componente não conhece `screen`, `session`, `transaction`,
`packageSize` nem nenhum conceito de domínio — cada um dos 8 call sites
continua dono do próprio estado/callback, só delega a apresentação visual.

Migradas exatamente as 8 ocorrências, preservando mensagem (incluindo JSX
dinâmico/pluralização/condicionais), labels, ícone e `destructive` de cada
uma: `confirmarExcluirUma`, `confirmarExcluirRecorrencia` (ambas com ícone
`Trash2`, vermelho); `confirmarReagendarComVinculo`,
`confirmarDesmarcarComVinculo` (sem ícone, `destructive={false}`, dourado
padrão); `confirmarExcluir` (ícone `Trash2`, vermelho, mensagem dinâmica com
`linkedSessions.length`/`sessionWord`/`tx.packageSize`); `confirmarVincular`
(ícone `Repeat`, vermelho — `onCancel` mantém as duas ações originais,
`setPendingLinkSessionId(null)` **e** `setScreen("detalhe")`, exatamente
como antes); `confirmarCancelar`, `confirmarReembolsar` (sem ícone,
vermelho, `cancelLabel="Voltar"` em vez do padrão "Cancelar", mensagem
dinâmica com `consumido`). Nenhum estado, handler, função Supabase, schema,
auditoria, cálculo ou texto fora dessas 8 telas foi tocado.

Validado por `tsc --noEmit`, `eslint` (0 erros; 1 warning pré-existente e
não relacionado, linha 1595) e `next build`, todos limpos. Regressão via
harness temporário (`__P1_11_ConfirmScreenTestHarness`, renderizando
`SessionActionModal` e `TransactionDetailModal` com dados sintéticos —
removido após o uso) cobrindo as 8 telas: mensagem, botões, ícone e cor
idênticos ao comportamento pré-refactor em todas; cancelar/voltar levou de
volta ao mesmo estado anterior em todas, incluindo a dupla ação de
`confirmarVincular`; confirmar produziu o mesmo efeito de dados em todas
(`onExcluirOne`/`onExcluirRecorrencia` das telas de sessão; `onDelete`,
`onLink` com o id correto, `onUpdateStatus("Cancelado")` e
`onUpdateStatus("Reembolsado")` — todos seguidos do fechamento do modal
onde já acontecia antes). Nenhum erro no console. Harness, rota
`/preview-test` e bypass de middleware totalmente removidos ao final;
`/preview-test` voltou a redirecionar pra `/login`.
