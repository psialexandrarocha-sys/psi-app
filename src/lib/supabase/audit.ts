import { createClient } from "@/lib/supabase/client";

/**
 * Auditoria como recurso transversal do sistema — qualquer módulo (Agenda,
 * Financeiro, Pacientes, Pacotes etc.) registra aqui, não existe uma
 * auditoria "do Financeiro" ou "da Agenda" separada. Ver docs/domain-model.md §7.
 *
 * Falha ao registrar auditoria nunca deve impedir a operação principal —
 * por isso esta função nunca lança erro, só registra no console.
 */

export type AuditAction = "criacao" | "atualizacao" | "exclusao_logica" | "restauracao";

export async function logAudit(params: {
  action: AuditAction;
  tableName: string;
  recordId: string;
  oldValue?: unknown;
  newValue?: unknown;
  reason?: string | null;
}) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { error } = await supabase.from("audit_log").insert({
      user_id: user?.id ?? null,
      action: params.action,
      table_name: params.tableName,
      record_id: params.recordId,
      old_value: params.oldValue ?? null,
      new_value: params.newValue ?? null,
      reason: params.reason ?? null,
    });
    if (error) console.error("Falha ao registrar auditoria:", error);
  } catch (err) {
    console.error("Falha ao registrar auditoria:", err);
  }
}
