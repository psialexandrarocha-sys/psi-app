import { createClient } from "@/lib/supabase/client";
import { logAudit } from "@/lib/supabase/audit";

/* ----------------------------- tipos de UI (usados pelos componentes) ----------------------------- */

export type Patient = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  cpf: string | null;
  birth: string | null;
  gender: string | null;
  address: string | null;
  profession: string | null;
  education: string | null;
  status: string;
  frequency: string | null;
  value: number | null;
  approach: string | null;
  treatmentStart: string | null;
  notes: string | null;
  registeredAt: string;
};

export type ProfileRole = "psicologa" | "assistente";

export type Profile = { id: string; name: string; role: ProfileRole };

/**
 * Qual tabela/view usar pra acessar pacientes. "patients" tem a coluna
 * "notes" (prontuário) e só é acessível via RLS pra role 'psicologa'.
 * "patients_admin" é a view sem essa coluna, usada pela assistente — o
 * campo de anotações clínicas nunca chega no cliente nesse caso.
 */
export type PatientSource = "patients" | "patients_admin";

export function patientSourceForRole(role: ProfileRole | null): PatientSource {
  return role === "psicologa" ? "patients" : "patients_admin";
}

export type PatientWritable = {
  name?: string;
  email?: string | null;
  phone?: string | null;
  cpf?: string | null;
  birthDate?: string | null; // ISO yyyy-mm-dd
  gender?: string | null;
  address?: string | null;
  profession?: string | null;
  education?: string | null;
  status?: string;
  frequency?: string | null;
  value?: number | null;
  approach?: string | null;
  treatmentStartDate?: string | null; // ISO yyyy-mm-dd
  notes?: string | null; // ignorado quando source = "patients_admin"
};

export type Guardian = {
  id: string;
  patientId: string;
  patient: string;
  name: string;
  kinship: string | null;
  phone: string | null;
  email: string | null;
};

export type Appointment = {
  id: string;
  patientId: string | null;
  patient: string;
  date: string;
  start: string;
  end: string;
  status: string;
  modality: string | null;
  cancelReason: string | null;
  notes: string | null;
  transactionId: string | null;
};

export type TransactionType = "receita" | "despesa";

export type Transaction = {
  id: string;
  patientId: string | null;
  date: string;
  type: TransactionType;
  category: string | null;
  context: string | null;
  label: string;
  note: string;
  value: number;
  method: string;
  status: string;
  attachments: string[];
  packageSize: number | null;
};

export type KanbanCard = { id: string; text: string };
export type KanbanBoard = Record<string, KanbanCard[]>;

export const KANBAN_COLUMNS = ["A fazer", "Em andamento", "Concluído"];

/* ----------------------------- conversões de data ----------------------------- */

function isoToBR(iso: string | null): string | null {
  if (!iso) return null;
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

function timeToHM(t: string | null): string {
  if (!t) return "";
  return t.slice(0, 5);
}

/* ----------------------------- status: DB (minúsculo/sem acento) <-> UI ----------------------------- */

const APPOINTMENT_STATUS_DB_TO_UI: Record<string, string> = {
  agendado: "Agendado",
  concluido: "Concluído",
  falta: "Falta",
  cancelado: "Cancelado",
  confirmado: "Confirmado",
  reagendada: "Reagendada",
};
const APPOINTMENT_STATUS_UI_TO_DB: Record<string, string> = Object.fromEntries(
  Object.entries(APPOINTMENT_STATUS_DB_TO_UI).map(([db, ui]) => [ui, db]),
);

const TRANSACTION_STATUS_DB_TO_UI: Record<string, string> = {
  recebido: "Recebido",
  pendente: "Pendente",
  cancelado: "Cancelado",
  reembolsado: "Reembolsado",
};
const TRANSACTION_STATUS_UI_TO_DB: Record<string, string> = Object.fromEntries(
  Object.entries(TRANSACTION_STATUS_DB_TO_UI).map(([db, ui]) => [ui, db]),
);

/* ----------------------------- perfil da usuária logada ----------------------------- */

export async function fetchCurrentProfile(): Promise<Profile | null> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data, error } = await supabase
    .from("profiles")
    .select("id, name, role")
    .eq("id", user.id)
    .single();
  if (error || !data) return null;
  return data as Profile;
}

/* ----------------------------- pacientes ----------------------------- */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapPatientRow(p: any): Patient {
  return {
    id: p.id,
    name: p.name,
    email: p.email,
    phone: p.phone,
    cpf: p.cpf,
    birth: isoToBR(p.birth_date),
    gender: p.gender,
    address: p.address,
    profession: p.profession,
    education: p.education,
    status: p.status ?? "Ativo",
    frequency: p.frequency,
    value: p.session_value,
    approach: p.approach,
    treatmentStart: isoToBR(p.treatment_start),
    notes: p.notes ?? null,
    registeredAt: new Date(p.created_at).toLocaleString("pt-BR"),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toDbPatientRow(input: PatientWritable, includeNotes: boolean): Record<string, any> {
  const row: Record<string, unknown> = {};
  if (input.name !== undefined) row.name = input.name;
  if (input.email !== undefined) row.email = input.email;
  if (input.phone !== undefined) row.phone = input.phone;
  if (input.cpf !== undefined) row.cpf = input.cpf;
  if (input.birthDate !== undefined) row.birth_date = input.birthDate;
  if (input.gender !== undefined) row.gender = input.gender;
  if (input.address !== undefined) row.address = input.address;
  if (input.profession !== undefined) row.profession = input.profession;
  if (input.education !== undefined) row.education = input.education;
  if (input.status !== undefined) row.status = input.status;
  if (input.frequency !== undefined) row.frequency = input.frequency;
  if (input.value !== undefined) row.session_value = input.value;
  if (input.approach !== undefined) row.approach = input.approach;
  if (input.treatmentStartDate !== undefined) row.treatment_start = input.treatmentStartDate;
  if (includeNotes && input.notes !== undefined) row.notes = input.notes;
  return row;
}

export async function fetchPatients(source: PatientSource = "patients"): Promise<Patient[]> {
  const supabase = createClient();
  const { data, error } = await supabase.from(source).select("*").order("name");
  if (error) throw error;
  return (data ?? []).map(mapPatientRow);
}

export async function insertPatient(source: PatientSource, input: PatientWritable): Promise<Patient> {
  const supabase = createClient();
  const row = toDbPatientRow(input, source === "patients");
  if (row.status === undefined) row.status = "Ativo";
  const { data, error } = await supabase.from(source).insert(row).select().single();
  if (error) throw error;
  return mapPatientRow(data);
}

export async function updatePatient(source: PatientSource, id: string, input: PatientWritable): Promise<Patient> {
  const supabase = createClient();
  const row = toDbPatientRow(input, source === "patients");
  const { data, error } = await supabase.from(source).update(row).eq("id", id).select().single();
  if (error) throw error;
  return mapPatientRow(data);
}

export async function deletePatient(id: string) {
  const supabase = createClient();
  const { error } = await supabase.from("patients").delete().eq("id", id);
  if (error) throw error;
}

/* ----------------------------- responsáveis ----------------------------- */

export async function fetchGuardians(): Promise<Guardian[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("guardians")
    .select("id, patient_id, name, kinship, phone, email, patients(name)");
  if (error) throw error;
  return (data ?? []).map((g) => {
    const patientRel = g.patients as unknown as { name: string } | { name: string }[] | null;
    const patientName = Array.isArray(patientRel) ? patientRel[0]?.name : patientRel?.name;
    return {
      id: g.id,
      patientId: g.patient_id,
      patient: patientName ?? "",
      name: g.name,
      kinship: g.kinship,
      phone: g.phone,
      email: g.email,
    };
  });
}

/* ----------------------------- agendamentos ----------------------------- */

const APPOINTMENTS_SELECT = "id, patient_id, date, start_time, end_time, status, modality, cancel_reason, notes, transaction_id, patients(name)";

// Soft delete é responsabilidade desta camada de acesso a dados, não do RLS
// (RLS trata só permissão de acesso — ver docs/domain-model.md §9). Toda
// leitura de appointments deve passar por aqui, nunca direto por
// `supabase.from("appointments")`, pra "deleted_at is null" nunca ser
// esquecido numa consulta nova. Se um dia precisarmos ver excluídos
// (auditoria/restauração/histórico), a função explícita entra aqui do lado,
// sem mudar o comportamento padrão desta.
function activeAppointmentsQuery(supabase: ReturnType<typeof createClient>) {
  return supabase.from("appointments").select(APPOINTMENTS_SELECT).is("deleted_at", null);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapAppointmentRow(a: any): Appointment {
  const patientRel = a.patients as unknown as { name: string } | { name: string }[] | null;
  const patientName = Array.isArray(patientRel) ? patientRel[0]?.name : patientRel?.name;
  return {
    id: a.id,
    patientId: a.patient_id,
    patient: patientName ?? "—",
    date: a.date,
    start: timeToHM(a.start_time),
    end: timeToHM(a.end_time),
    status: APPOINTMENT_STATUS_DB_TO_UI[a.status] ?? a.status,
    modality: a.modality,
    cancelReason: a.cancel_reason,
    notes: a.notes,
    transactionId: a.transaction_id ?? null,
  };
}

export async function fetchAppointments(): Promise<Appointment[]> {
  const supabase = createClient();
  const { data, error } = await activeAppointmentsQuery(supabase)
    .order("date")
    .order("start_time");
  if (error) throw error;
  return (data ?? []).map(mapAppointmentRow);
}

export type AppointmentWritable = {
  status?: string; // rótulo de UI, mapeado pro valor do banco
  cancelReason?: string | null;
  notes?: string | null;
  date?: string; // ISO yyyy-mm-dd
  start?: string; // HH:MM
  end?: string; // HH:MM
  modality?: string | null;
  transactionId?: string | null;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toDbAppointmentRow(input: AppointmentWritable): Record<string, any> {
  const row: Record<string, unknown> = {};
  if (input.status !== undefined) row.status = APPOINTMENT_STATUS_UI_TO_DB[input.status] ?? input.status.toLowerCase();
  if (input.cancelReason !== undefined) row.cancel_reason = input.cancelReason;
  if (input.notes !== undefined) row.notes = input.notes;
  if (input.date !== undefined) row.date = input.date;
  if (input.start !== undefined) row.start_time = input.start;
  if (input.end !== undefined) row.end_time = input.end;
  if (input.modality !== undefined) row.modality = input.modality;
  if (input.transactionId !== undefined) row.transaction_id = input.transactionId;
  return row;
}

export async function updateAppointment(id: string, input: AppointmentWritable) {
  const supabase = createClient();
  const row = toDbAppointmentRow(input);
  const { data: before } = await supabase.from("appointments").select("*").eq("id", id).single();
  const { error } = await supabase.from("appointments").update(row).eq("id", id);
  if (error) throw error;
  void logAudit({ action: "atualizacao", tableName: "appointments", recordId: id, oldValue: before, newValue: row });
}

export async function updateAppointmentsByIds(ids: string[], input: AppointmentWritable) {
  if (ids.length === 0) return;
  const supabase = createClient();
  const row = toDbAppointmentRow(input);
  const { data: beforeRows } = await supabase.from("appointments").select("*").in("id", ids);
  const { error } = await supabase.from("appointments").update(row).in("id", ids);
  if (error) throw error;
  await Promise.all(
    (beforeRows ?? []).map((before) =>
      logAudit({ action: "atualizacao", tableName: "appointments", recordId: before.id, oldValue: before, newValue: row })
    )
  );
}

export async function deleteAppointment(id: string) {
  const supabase = createClient();
  const { data: before } = await supabase.from("appointments").select("*").eq("id", id).single();
  const deletedAt = new Date().toISOString();
  const { error } = await supabase.from("appointments").update({ deleted_at: deletedAt }).eq("id", id);
  if (error) throw error;
  void logAudit({ action: "exclusao_logica", tableName: "appointments", recordId: id, oldValue: before, newValue: { deleted_at: deletedAt } });
}

export async function deleteAppointmentsByIds(ids: string[]) {
  if (ids.length === 0) return;
  const supabase = createClient();
  const { data: beforeRows } = await supabase.from("appointments").select("*").in("id", ids);
  const deletedAt = new Date().toISOString();
  const { error } = await supabase.from("appointments").update({ deleted_at: deletedAt }).in("id", ids);
  if (error) throw error;
  await Promise.all(
    (beforeRows ?? []).map((before) =>
      logAudit({ action: "exclusao_logica", tableName: "appointments", recordId: before.id, oldValue: before, newValue: { deleted_at: deletedAt } })
    )
  );
}

export async function insertAppointment(input: {
  patientId: string | null;
  date: string;
  start: string;
  end: string;
  modality: string | null;
  status: string;
}): Promise<Appointment> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("appointments")
    .insert({
      patient_id: input.patientId,
      date: input.date,
      start_time: input.start,
      end_time: input.end,
      modality: input.modality,
      status: APPOINTMENT_STATUS_UI_TO_DB[input.status] ?? input.status.toLowerCase(),
    })
    .select(APPOINTMENTS_SELECT)
    .single();
  if (error) throw error;
  void logAudit({ action: "criacao", tableName: "appointments", recordId: data.id, oldValue: null, newValue: data });
  return mapAppointmentRow(data);
}

/* ----------------------------- financeiro ----------------------------- */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapTransactionRow(t: any): Transaction {
  return {
    id: t.id,
    patientId: t.patient_id,
    date: t.date,
    type: (t.type as TransactionType) ?? "receita",
    category: t.category ?? null,
    context: t.context ?? null,
    label: t.label ?? "—",
    note: t.description ?? "",
    value: Number(t.value),
    method: t.method ?? "-",
    status: TRANSACTION_STATUS_DB_TO_UI[t.status] ?? t.status,
    attachments: t.attachments ?? [],
    packageSize: t.package_size ?? null,
  };
}

// Mesmo princípio de activeAppointmentsQuery acima: soft delete é filtrado
// aqui, na camada de acesso a dados — não no RLS. Toda leitura de
// transactions passa por aqui.
function activeTransactionsQuery(supabase: ReturnType<typeof createClient>) {
  return supabase.from("transactions").select("*").is("deleted_at", null);
}

export async function fetchTransactions(): Promise<Transaction[]> {
  const supabase = createClient();
  const { data, error } = await activeTransactionsQuery(supabase).order("date", { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapTransactionRow);
}

export type TransactionWritable = {
  label: string;
  note: string;
  value: number;
  method: string;
  status: string;
  type: TransactionType;
  category: string | null;
  context: string | null;
  attachments: string[];
  patientId?: string | null;
  date: string;
  packageSize?: number | null;
};

export async function insertTransaction(input: TransactionWritable): Promise<Transaction> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("transactions")
    .insert({
      patient_id: input.patientId ?? null,
      date: input.date,
      description: input.note,
      label: input.label,
      value: input.value,
      method: input.method,
      status: TRANSACTION_STATUS_UI_TO_DB[input.status] ?? input.status.toLowerCase(),
      type: input.type,
      category: input.category,
      context: input.context,
      attachments: input.attachments,
      package_size: input.packageSize ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  void logAudit({ action: "criacao", tableName: "transactions", recordId: data.id, oldValue: null, newValue: data });
  return mapTransactionRow(data);
}

export async function markTransactionReceived(id: string, method: string) {
  const supabase = createClient();
  const { data: before } = await supabase.from("transactions").select("*").eq("id", id).single();
  const newValue = { status: "recebido", method };
  const { error } = await supabase.from("transactions").update(newValue).eq("id", id);
  if (error) throw error;
  void logAudit({ action: "atualizacao", tableName: "transactions", recordId: id, oldValue: before, newValue });
}

// Máquina de estados mínima (docs/domain-model.md §3): só as duas transições
// terminais aprovadas — Pendente→Cancelado e Recebido→Reembolsado. Nenhuma
// outra combinação deve chamar esta função (a UI só oferece essas duas).
export async function updateTransactionStatus(id: string, status: "Cancelado" | "Reembolsado") {
  const supabase = createClient();
  const { data: before } = await supabase.from("transactions").select("*").eq("id", id).single();
  const newValue = { status: TRANSACTION_STATUS_UI_TO_DB[status] };
  const { error } = await supabase.from("transactions").update(newValue).eq("id", id);
  if (error) throw error;
  void logAudit({ action: "atualizacao", tableName: "transactions", recordId: id, oldValue: before, newValue });
}

// Antes de "ocultar" a transação via soft delete, desvincula qualquer sessão
// que aponte pra ela — reproduz o comportamento que a FK `on delete set
// null` dava quando a exclusão era física, pra nenhuma sessão ficar
// apontando pra uma transação invisível. Candidata a virar regra de domínio
// centralizada (ou trigger) quando essa camada existir — ver
// docs/domain-model.md §9. As duas escritas (desvincular + soft-delete) não
// são atômicas hoje — mesmo débito de "operação multi-entidade" registrado lá.
export async function deleteTransaction(id: string) {
  const supabase = createClient();
  const { data: before } = await supabase.from("transactions").select("*").eq("id", id).single();
  const { data: linkedBefore } = await supabase.from("appointments").select("*").eq("transaction_id", id);

  const { error: unlinkError } = await supabase.from("appointments").update({ transaction_id: null }).eq("transaction_id", id);
  if (unlinkError) throw unlinkError;
  await Promise.all(
    (linkedBefore ?? []).map((session) =>
      logAudit({
        action: "atualizacao",
        tableName: "appointments",
        recordId: session.id,
        oldValue: session,
        newValue: { transaction_id: null },
        reason: "Desvinculado automaticamente: transação de origem foi excluída",
      })
    )
  );

  const deletedAt = new Date().toISOString();
  const { error } = await supabase.from("transactions").update({ deleted_at: deletedAt }).eq("id", id);
  if (error) throw error;
  void logAudit({ action: "exclusao_logica", tableName: "transactions", recordId: id, oldValue: before, newValue: { deleted_at: deletedAt } });
}

/* ----------------------------- kanban ----------------------------- */

export async function fetchKanban(): Promise<KanbanBoard> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("kanban_cards")
    .select("id, column_name, text, position")
    .order("position");
  if (error) throw error;
  const board: KanbanBoard = {};
  for (const col of KANBAN_COLUMNS) board[col] = [];
  for (const row of data ?? []) {
    if (!board[row.column_name]) board[row.column_name] = [];
    board[row.column_name].push({ id: row.id, text: row.text });
  }
  return board;
}

export async function insertKanbanCard(columnName: string, text: string, position: number): Promise<KanbanCard> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("kanban_cards")
    .insert({ column_name: columnName, text, position })
    .select()
    .single();
  if (error) throw error;
  return { id: data.id, text: data.text };
}

export async function moveKanbanCard(id: string, columnName: string, position: number) {
  const supabase = createClient();
  const { error } = await supabase
    .from("kanban_cards")
    .update({ column_name: columnName, position })
    .eq("id", id);
  if (error) throw error;
}

export async function deleteKanbanCard(id: string) {
  const supabase = createClient();
  const { error } = await supabase.from("kanban_cards").delete().eq("id", id);
  if (error) throw error;
}
