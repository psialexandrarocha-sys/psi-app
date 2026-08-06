"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  Home, Calendar, Users, Wallet, Kanban, FileText, GraduationCap,
  HelpCircle, Settings, Search, Plus, Upload, Download, ChevronLeft,
  ChevronRight, X, Cake, ArrowUpRight, MoreHorizontal,
  FileSignature, ScrollText, Stamp, UserPlus, CalendarPlus, Receipt,
  FilePlus2, LayoutList, Trash2, Check, Loader2, GripVertical, Archive,
  Heart, AlertCircle, Menu, Sun, Moon, LogOut, Play, CheckCircle2, Repeat,
} from "lucide-react";
import { signOut } from "@/app/login/actions";
import {
  type Patient, type Guardian, type Appointment, type Transaction, type KanbanBoard,
  type PatientWritable, type PatientSource, type ProfileRole,
  type TransactionWritable, type TransactionType,
  KANBAN_COLUMNS,
  fetchPatients, insertPatient, updatePatient, deletePatient, patientSourceForRole,
  fetchCurrentProfile,
  fetchGuardians,
  fetchAppointments, updateAppointment, updateAppointmentsByIds,
  deleteAppointment, deleteAppointmentsByIds, insertAppointment,
  fetchTransactions, insertTransaction, markTransactionReceived, updateTransactionStatus, deleteTransaction,
  fetchKanban, insertKanbanCard, moveKanbanCard, deleteKanbanCard,
} from "@/lib/supabase/clinica";

/* ----------------------------- design tokens (tema claro é o padrão) ----------------------------- */
const LIGHT_THEME = {
  ink: "#2A2724", inkSoft: "#5B554C", muted: "#8C8477", hair: "#E7E0D3",
  cream: "#F6F2E9", card: "#FFFFFF", mutedTint: "#EFEAE0",
  gold: "#AD8A4E", goldDeep: "#8C6E38", goldTint: "#F1E6CD",
  sage: "#71876B", sageTint: "#E7EEE3", rust: "#B15A42", rustTint: "#F5E3DD",
  amber: "#C08A3E", amberTint: "#F6EAD4",
  sidebarBg: "#FFFFFF", sidebarBorder: "#E7E0D3", sidebarText: "#2A2724", sidebarTextMuted: "#8C8477",
  sidebarActiveBg: "#F1E6CD", sidebarActiveText: "#8C6E38",
  ctaBg: "#8C6E38", ctaText: "#FFFFFF", ctaBgDisabled: "#D8CBAE",
  shadow: "rgba(42,39,36,0.07)",
};

const DARK_THEME = {
  ink: "#EDE8DD", inkSoft: "#C9C2B3", muted: "#8F887A", hair: "#3A362F",
  cream: "#191714", card: "#231F1B", mutedTint: "rgba(255,255,255,0.06)",
  gold: "#C7A263", goldDeep: "#E9CB98", goldTint: "rgba(199,162,99,0.16)",
  sage: "#96AC8E", sageTint: "rgba(150,172,142,0.16)", rust: "#D98872", rustTint: "rgba(217,136,114,0.16)",
  amber: "#E0AE6C", amberTint: "rgba(224,174,108,0.16)",
  sidebarBg: "#151311", sidebarBorder: "#2E2A26", sidebarText: "#F3EEE2", sidebarTextMuted: "#9A9284",
  sidebarActiveBg: "rgba(199,162,99,0.16)", sidebarActiveText: "#E9CB98",
  ctaBg: "#C7A263", ctaText: "#191714", ctaBgDisabled: "#4A443C",
  shadow: "rgba(0,0,0,0.35)",
};

// T é mutado em memória quando o tema muda — todos os componentes leem T.xxx a cada render.
const T = { ...LIGHT_THEME };
function applyTheme(name: string) { Object.assign(T, name === "dark" ? DARK_THEME : LIGHT_THEME); }

function Fonts() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,500&family=Jost:wght@300;400;500;600&display=swap');
      * { box-sizing: border-box; }
      .cx-app { font-family: 'Jost', sans-serif; color: ${T.ink}; background: ${T.cream}; }
      .cx-display { font-family: 'Playfair Display', serif; }
      .cx-num { font-variant-numeric: tabular-nums; }
      .cx-scroll::-webkit-scrollbar { width: 6px; height: 6px; }
      .cx-scroll::-webkit-scrollbar-thumb { background: ${T.hair}; border-radius: 6px; }
      .cx-focus:focus-visible { outline: 2px solid ${T.gold}; outline-offset: 2px; }
      .cx-card-hover { transition: box-shadow .16s ease, transform .16s ease, border-color .16s ease; }
      .cx-card-hover:hover { box-shadow: 0 6px 20px ${T.shadow}; transform: translateY(-1px); border-color: ${T.gold}; }
      .cx-row-hover { transition: background .12s ease; }
      .cx-row-hover:hover { background: ${T.cream}; }
      .cx-btn { transition: filter .12s ease, background .12s ease, border-color .12s ease; }
      .cx-btn:hover { filter: brightness(1.06); }
      .cx-nav-btn { transition: background .12s ease, color .12s ease; position: relative; }
      .cx-drop-over { outline: 2px dashed ${T.gold}; outline-offset: -2px; border-radius: 12px; }
      .cx-fadein { animation: cxfade .18s ease; }
      .cx-daycell { transition: background .12s ease, border-color .12s ease; cursor: pointer; }
      .cx-daycell:hover { border-color: ${T.gold} !important; }
      @keyframes cxfade { from { opacity: 0; transform: translateY(3px);} to { opacity: 1; transform: translateY(0);} }
      @keyframes cxspin { to { transform: rotate(360deg); } }
      @media (prefers-reduced-motion: reduce) { .cx-app * { transition: none !important; animation: none !important; } }

      /* ---- grids responsivos: colapsam sozinhos, sem precisar de passos manuais ---- */
      .cx-grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
      .cx-grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
      .cx-grid-main { display: grid; grid-template-columns: 1.4fr 1fr; gap: 16px; }
      .cx-grid-fin { display: grid; grid-template-columns: 1.3fr 1fr; gap: 16px; }
      .cx-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
      .cx-config-grid { display: grid; grid-template-columns: 220px 1fr; gap: 20px; }
      @media (max-width: 900px) {
        .cx-grid-4 { grid-template-columns: repeat(2, 1fr); }
        .cx-grid-3 { grid-template-columns: repeat(2, 1fr); }
        .cx-grid-main { grid-template-columns: 1fr; }
        .cx-grid-fin { grid-template-columns: 1fr; }
        .cx-config-grid { grid-template-columns: 1fr; }
      }
      @media (max-width: 560px) {
        .cx-grid-4 { grid-template-columns: 1fr; }
        .cx-grid-3 { grid-template-columns: 1fr; }
        .cx-grid-2 { grid-template-columns: 1fr; }
      }

      /* ---- sidebar vira gaveta deslizante no celular / janela estreita ---- */
      .cx-menu-btn { display: none; }
      .cx-mobile-title { display: none; }
      @media (max-width: 900px) {
        .cx-menu-btn { display: flex !important; }
        .cx-mobile-title { display: flex !important; }
        .cx-sidebar { position: fixed !important; inset: 0 auto 0 0; height: 100vh; transform: translateX(-100%); transition: transform .22s ease; z-index: 70; }
        .cx-sidebar.cx-open { transform: translateX(0); box-shadow: 16px 0 32px rgba(0,0,0,0.18); }
        .cx-main-content { padding: 64px 16px 24px !important; }
      }
    `}</style>
  );
}

/* ----------------------------- shared bits ----------------------------- */
function Avatar({ name, size = 36, tone = "gold" }: { name: string; size?: number; tone?: "gold" | "sage" }) {
  const initials = name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const bg = tone === "gold" ? T.goldTint : T.sageTint;
  const fg = tone === "gold" ? T.goldDeep : T.sage;
  return (
    <div style={{ width: size, height: size, borderRadius: "50%", background: bg, color: fg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.36, fontWeight: 600, flexShrink: 0, letterSpacing: 0.3 }}>
      {initials}
    </div>
  );
}

function Badge({ children, tone = "muted" }: { children: React.ReactNode; tone?: "muted" | "gold" | "sage" | "rust" | "amber" }) {
  const map = {
    muted: { bg: T.mutedTint, fg: T.inkSoft }, gold: { bg: T.goldTint, fg: T.goldDeep },
    sage: { bg: T.sageTint, fg: T.sage }, rust: { bg: T.rustTint, fg: T.rust },
    amber: { bg: T.amberTint, fg: T.amber },
  };
  const c = map[tone] || map.muted;
  return <span style={{ background: c.bg, color: c.fg, fontSize: 11.5, fontWeight: 500, padding: "3px 9px", borderRadius: 20, whiteSpace: "nowrap", letterSpacing: 0.2 }}>{children}</span>;
}

function Card({ children, style, hoverable, onClick, className = "", ...rest }: React.HTMLAttributes<HTMLDivElement> & { hoverable?: boolean }) {
  return (
    <div onClick={onClick} className={`${hoverable ? "cx-card-hover" : ""} ${className}`} style={{ background: T.card, border: `1px solid ${T.hair}`, borderRadius: 14, padding: 20, cursor: onClick ? "pointer" : "default", ...style }} {...rest}>
      {children}
    </div>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: 11, letterSpacing: 1.5, textTransform: "uppercase", color: T.muted, fontWeight: 500, marginBottom: 6 }}>{children}</div>;
}

function GhostButton({ children, icon: Icon, onClick, style, type = "button" }: { children?: React.ReactNode; icon?: React.ElementType; onClick?: () => void; style?: React.CSSProperties; type?: "button" | "submit" }) {
  return (
    <button type={type} onClick={onClick} className="cx-focus cx-btn" style={{ display: "flex", alignItems: "center", gap: 7, background: "transparent", border: `1px solid ${T.hair}`, borderRadius: 9, padding: "8px 14px", fontFamily: "Jost", fontSize: 13.5, color: T.inkSoft, cursor: "pointer", ...style }}>
      {Icon && <Icon size={15} />}{children}
    </button>
  );
}

function GoldButton({ children, icon: Icon, onClick, style, type = "button", disabled }: { children?: React.ReactNode; icon?: React.ElementType; onClick?: () => void; style?: React.CSSProperties; type?: "button" | "submit"; disabled?: boolean }) {
  return (
    <button type={type} onClick={onClick} disabled={disabled} className="cx-focus cx-btn" style={{ display: "flex", alignItems: "center", gap: 7, background: disabled ? T.ctaBgDisabled : T.ctaBg, border: "none", borderRadius: 9, padding: "9px 16px", fontFamily: "Jost", fontSize: 13.5, color: disabled ? T.muted : T.ctaText, cursor: disabled ? "not-allowed" : "pointer", fontWeight: 500, ...style }}>
      {Icon && <Icon size={15} color={disabled ? T.muted : T.ctaText} />}{children}
    </button>
  );
}

function Modal({ title, onClose, children, width = 460 }: { title: string; onClose: () => void; children: React.ReactNode; width?: number }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(35,33,32,0.42)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, padding: 20 }} onClick={onClose}>
      <div className="cx-fadein" onClick={(e) => e.stopPropagation()} style={{ background: T.card, borderRadius: 16, width, maxWidth: "100%", maxHeight: "88vh", overflowY: "auto", padding: 24, border: `1px solid ${T.hair}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <div className="cx-display" style={{ fontSize: 18, fontWeight: 600 }}>{title}</div>
          <button onClick={onClose} className="cx-focus" style={{ background: "none", border: "none", cursor: "pointer", color: T.muted }}><X size={19} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

// Componente puramente presentacional — não conhece `screen`, `session`,
// `transaction`, `packageSize` ou qualquer conceito de domínio. Cada call
// site continua responsável pelos próprios callbacks/estado; este
// componente só renderiza o wrapper visual já usado nas 8 telas de
// confirmação do app (P0.1/P1.3/P1.6/P1.7/P1.8).
function ConfirmScreen({ children, onConfirm, onCancel, confirmLabel, cancelLabel = "Cancelar", icon, destructive = true }: {
  children: React.ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
  confirmLabel: string;
  cancelLabel?: string;
  icon?: React.ElementType;
  destructive?: boolean;
}) {
  return (
    <div>
      <div style={{ display: "flex", gap: 8, padding: 12, borderRadius: 8, background: T.rustTint, marginBottom: 14 }}>
        <AlertCircle size={16} color={T.rust} style={{ flexShrink: 0, marginTop: 1 }} />
        <div style={{ fontSize: 12.5 }}>{children}</div>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <GoldButton icon={icon} onClick={onConfirm} style={destructive ? { background: T.rust } : undefined}>{confirmLabel}</GoldButton>
        <GhostButton onClick={onCancel}>{cancelLabel}</GhostButton>
      </div>
    </div>
  );
}

function TextInput({ label, hint, ...props }: { label?: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div style={{ marginBottom: 14 }}>
      {label && <label style={{ fontSize: 12.5, color: T.inkSoft, display: "block", marginBottom: 6 }}>{label}</label>}
      <input className="cx-focus" style={{ width: "100%", padding: "10px 13px", borderRadius: 8, border: `1px solid ${T.hair}`, fontFamily: "Jost", fontSize: 13.5, background: T.cream }} {...props} />
      {hint && <div style={{ fontSize: 11.5, color: T.muted, marginTop: 5 }}>{hint}</div>}
    </div>
  );
}

type SelectOption = string | { value: string; label: string };
function SelectInput({ label, options, hint, ...props }: { label?: string; options: SelectOption[]; hint?: string } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div style={{ marginBottom: 14 }}>
      {label && <label style={{ fontSize: 12.5, color: T.inkSoft, display: "block", marginBottom: 6 }}>{label}</label>}
      <select className="cx-focus" style={{ width: "100%", padding: "10px 13px", borderRadius: 8, border: `1px solid ${T.hair}`, fontFamily: "Jost", fontSize: 13.5, background: T.cream }} {...props}>
        {options.map((o) => {
          const value = typeof o === "string" ? o : o.value;
          const text = typeof o === "string" ? o : o.label;
          return <option key={value} value={value}>{text}</option>;
        })}
      </select>
      {hint && <div style={{ fontSize: 11.5, color: T.muted, marginTop: 5 }}>{hint}</div>}
    </div>
  );
}

function LoadingBlock({ label }: { label: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, color: T.muted, fontSize: 13, padding: "30px 0", justifyContent: "center" }}>
      <Loader2 size={16} style={{ animation: "cxspin 1s linear infinite" }} />
      {label}
    </div>
  );
}

/* ----------------------------- date helpers ----------------------------- */
function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
const TODAY_ISO = todayISO();
const money = (v: number) => `R$ ${Number(v).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;
const dateBR = (iso: string) => { const [y, m, d] = iso.split("-"); return `${d}/${m}/${y}`; };
const MONTH_PT = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
function monthYearLabel(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return `${MONTH_PT[d.getMonth()]} de ${d.getFullYear()}`;
}

function isoWeekRange(iso: string) {
  const d = new Date(iso + "T00:00:00");
  const dow = d.getDay(); // 0 sun .. 6 sat
  const mondayOffset = dow === 0 ? -6 : 1 - dow;
  const monday = new Date(d); monday.setDate(d.getDate() + mondayOffset);
  const sunday = new Date(monday); sunday.setDate(monday.getDate() + 6);
  const toISO = (x: Date) => x.toISOString().slice(0, 10);
  return { start: toISO(monday), end: toISO(sunday) };
}

function agendaStatusTone(status: string): "rust" | "sage" | "gold" | "muted" {
  if (status === "Falta" || status === "Cancelado") return "rust";
  if (status === "Concluído" || status === "Confirmado") return "sage";
  if (status === "Reagendada") return "muted";
  return "gold"; // Agendado
}

// Máquina de estados da sessão (docs/domain-model.md §2). Concluído, Cancelado,
// Reagendada e Falta são terminais — Confirmar/Iniciar/Cancelar/Reagendar (e,
// no futuro, Marcar falta) só partem de Agendado/Confirmado.
const SESSION_ACTIVE_STATUSES = ["Agendado", "Confirmado"];
function isSessionActive(status: string): boolean {
  return SESSION_ACTIVE_STATUSES.includes(status);
}

// Máquina de estados da transação (docs/domain-model.md §3). Cancelado e
// Reembolsado são terminais — nenhuma transição de saída, e não aceitam
// novos vínculos de sessão (§3: transação terminal não é candidata válida
// pra novo vínculo, mas vínculos já existentes nunca são desfeitos).
function isTransactionTerminal(status: string): boolean {
  return status === "Cancelado" || status === "Reembolsado";
}

// Regra de domínio (docs/domain-model.md §2): "Marcar falta" só vale se a
// data+horário de início da sessão já passaram — nunca falta de sessão futura.
// Permite correção retroativa (sessão de semanas atrás).
function sessionDateTimeHasPassed(session: Appointment): boolean {
  if (session.date !== TODAY_ISO) return session.date < TODAY_ISO;
  const now = new Date();
  const nowHM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  return session.start <= nowHM;
}

function canMarcarFalta(session: Appointment): boolean {
  return isSessionActive(session.status) && sessionDateTimeHasPassed(session);
}

// Duas sessões pertencem à mesma série recorrente se forem do mesmo
// paciente (por patientId, nunca por nome — nomes são só dado de exibição,
// podem se repetir entre pacientes ou mudar depois), mesmo horário de
// início e mesmo dia da semana. Única fonte da verdade pra esse critério —
// tanto "Excluir recorrência" (via activeSeriesSessions) quanto "Reagendar
// recorrência" (handleReagendar) partem daqui, pra nunca duplicar a regra.
//
// Débito arquitetural: patientId + horário + dia da semana é uma heurística
// estrutural, não uma identidade de série de verdade — patientId sozinho
// não representa "esta recorrência". Uma evolução futura pode introduzir um
// seriesId/recurrenceGroupId persistido no banco (fora do escopo deste P1).
function sameRecurrenceSeries(a: Appointment, session: Appointment): boolean {
  return a.patientId != null && a.patientId === session.patientId && a.start === session.start &&
    new Date(a.date + "T00:00:00").getDay() === new Date(session.date + "T00:00:00").getDay();
}

// Sessões ativas (Agendado/Confirmado) da mesma série recorrente que
// `session`, com data igual ou posterior. "Excluir recorrência" só atua
// sobre esse conjunto: sessões Concluídas/Canceladas/Reagendadas/Falta são
// histórico clínico e nunca são removidas por uma exclusão em lote
// (docs/domain-model.md §2/§9).
function activeSeriesSessions(agendamentos: Appointment[], session: Appointment): Appointment[] {
  return agendamentos.filter((a) => sameRecurrenceSeries(a, session) && a.date >= session.date && isSessionActive(a.status));
}

// Única fonte da verdade pra "quais sessões estão vinculadas a esta
// transação" — reutilizada tanto pelo modal de detalhe (lista de sessões)
// quanto pela confirmação de exclusão em Financeiro (P1.3), pra nunca
// duplicar o critério de vínculo.
function linkedSessionsFor(agendamentos: Appointment[], transactionId: string): Appointment[] {
  return agendamentos.filter((a) => a.transactionId === transactionId);
}

// Rótulo de paciente pro <select> de seleção (NewEventModal/TransactionModal).
// O nome sozinho já não é mais o value da opção (isso agora é sempre
// patientId — docs/domain-model.md §9), mas duas pacientes com o mesmo nome
// ainda ficam indistinguíveis visualmente na lista sem um sufixo. Só entra
// sufixo quando há homônimas de verdade; nome sozinho permanece intacto
// quando não há ambiguidade. Usa só dado já existente no cadastro (nunca
// cria campo novo nem migração).
function patientOptionLabel(patient: Patient, patients: Patient[]): string {
  const homonyms = patients.filter((p) => p.name === patient.name);
  if (homonyms.length <= 1) return patient.name;
  const detail = patient.birth
    ? `nasc. ${dateBR(patient.birth)}`
    : patient.email
    ? patient.email
    : `cadastrada em ${dateBR(patient.registeredAt)}`;
  return `${patient.name} — ${detail}`;
}

function generateTimeOptions(): string[] {
  const out: string[] = [];
  for (let h = 6; h <= 23; h++) {
    for (let m = 0; m < 60; m += 5) {
      out.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
    }
  }
  return out;
}
const TIME_OPTIONS = generateTimeOptions();

const NAV = [
  { key: "inicio", label: "Início", icon: Home },
  { key: "agenda", label: "Agenda", icon: Calendar },
  { key: "pacientes", label: "Pacientes", icon: Users },
  { key: "financeiro", label: "Financeiro", icon: Wallet },
  { key: "produtividade", label: "Produtividade", icon: Kanban },
  { key: "documentos", label: "Documentos", icon: FileText },
  { key: "supervisao", label: "Supervisão", icon: GraduationCap },
  { key: "duvidas", label: "Dúvidas", icon: HelpCircle },
  { key: "config", label: "Configurações", icon: Settings },
];

/* ----------------------------- sidebar ----------------------------- */
function Sidebar({ active, onChange, mobileOpen, onClose, theme, onToggleTheme }: {
  active: string; onChange: (k: string) => void; mobileOpen: boolean; onClose: () => void;
  theme: string; onToggleTheme: () => void;
}) {
  return (
    <>
      {mobileOpen && (
        <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(20,18,16,0.35)", zIndex: 65 }} />
      )}
      <div className={`cx-sidebar ${mobileOpen ? "cx-open" : ""}`} style={{ width: 232, flexShrink: 0, background: T.sidebarBg, borderRight: `1px solid ${T.sidebarBorder}`, height: "100%", display: "flex", flexDirection: "column", padding: "22px 14px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 11, padding: "0 8px 22px", borderBottom: `1px solid ${T.sidebarBorder}`, marginBottom: 14 }}>
          <div style={{ width: 38, height: 38, borderRadius: "50%", border: `1.5px solid ${T.gold}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Playfair Display", color: T.gold, fontSize: 15, fontWeight: 600, flexShrink: 0 }}>AR</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="cx-display" style={{ color: T.sidebarText, fontSize: 14.5, lineHeight: 1.2 }}>Alexandra Rocha</div>
            <div style={{ color: T.sidebarTextMuted, fontSize: 11 }}>CRP 10/09623 AP</div>
          </div>
          <button onClick={onClose} className="cx-focus cx-menu-btn" style={{ display: "none", background: "none", border: "none", color: T.sidebarTextMuted, cursor: "pointer" }}>
            <X size={18} />
          </button>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 2, flex: 1 }}>
          {NAV.map(({ key, label, icon: Icon }) => {
            const isActive = active === key;
            return (
              <button key={key} onClick={() => onChange(key)} className="cx-focus cx-nav-btn" style={{ display: "flex", alignItems: "center", gap: 11, padding: "10px 12px", borderRadius: 8, border: "none", cursor: "pointer", textAlign: "left", background: isActive ? T.sidebarActiveBg : "transparent", color: isActive ? T.sidebarActiveText : T.sidebarTextMuted, fontFamily: "Jost", fontSize: 13.8, fontWeight: isActive ? 500 : 400 }}>
                {isActive && <span style={{ position: "absolute", left: 0, top: 6, bottom: 6, width: 3, borderRadius: 3, background: T.gold }} />}
                <Icon size={17} />{label}
              </button>
            );
          })}
        </div>
        <button onClick={onToggleTheme} className="cx-focus" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, border: `1px solid ${T.sidebarBorder}`, borderRadius: 9, padding: "9px 12px", background: "transparent", color: T.sidebarTextMuted, fontFamily: "Jost", fontSize: 12.5, cursor: "pointer", marginBottom: 8 }}>
          {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
          {theme === "dark" ? "Modo claro" : "Modo escuro"}
        </button>
        <button onClick={() => { void signOut(); }} className="cx-focus" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, border: `1px solid ${T.sidebarBorder}`, borderRadius: 9, padding: "9px 12px", background: "transparent", color: T.sidebarTextMuted, fontFamily: "Jost", fontSize: 12.5, cursor: "pointer" }}>
          <LogOut size={15} />
          Sair
        </button>
      </div>
    </>
  );
}

function MobileTopBar({ onOpenMenu }: { onOpenMenu: () => void }) {
  return (
    <div className="cx-mobile-title" style={{ display: "none", position: "fixed", top: 0, left: 0, right: 0, height: 54, background: T.sidebarBg, borderBottom: `1px solid ${T.sidebarBorder}`, alignItems: "center", gap: 12, padding: "0 16px", zIndex: 55 }}>
      <button onClick={onOpenMenu} className="cx-menu-btn cx-focus" style={{ display: "none", background: "none", border: "none", color: T.ink, cursor: "pointer" }}>
        <Menu size={21} />
      </button>
      <div className="cx-display" style={{ fontSize: 15, fontWeight: 600 }}>ARM Psicologia</div>
    </div>
  );
}

function TopBar({ title, subtitle, right }: { title: string; subtitle: string; right?: React.ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 26, flexWrap: "wrap", gap: 12 }}>
      <div>
        <Eyebrow>{subtitle}</Eyebrow>
        <h1 className="cx-display" style={{ fontSize: 27, margin: 0, fontWeight: 600 }}>{title}</h1>
      </div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>{right}</div>
    </div>
  );
}

/* ----------------------------- Início ----------------------------- */
function Inicio({ onNav, openPatientModal, openTransactionModal, openAppointmentModal, financeiro, agendamentos, patients }: {
  onNav: (k: string) => void; openPatientModal: () => void; openTransactionModal: () => void; openAppointmentModal: () => void;
  financeiro: Transaction[]; agendamentos: Appointment[]; patients: Patient[];
}) {
  const stats = useMemo(() => {
    const monthPrefix = TODAY_ISO.slice(0, 7); // ex.: "2026-07"
    const receitaMes = financeiro.filter((f) => f.type !== "despesa" && f.status === "Recebido" && f.date.startsWith(monthPrefix)).reduce((a, f) => a + f.value, 0);

    const { start, end } = isoWeekRange(TODAY_ISO);
    const weekSessions = agendamentos.filter((a) => a.date >= start && a.date <= end);
    const weekAgendadas = weekSessions.filter((a) => a.status === "Agendado").length;

    const pendentesFin = financeiro.filter((f) => f.status === "Pendente");
    const faltas = agendamentos.filter((a) => a.status === "Falta");
    const pendencias = pendentesFin.length + faltas.length;

    const today = new Date(TODAY_ISO + "T00:00:00");
    const bdays = patients.map((p) => {
      if (!p.birth) return null;
      const [d, m, y] = p.birth.split("/").map(Number);
      const thisYear = today.getFullYear();
      let next = new Date(thisYear, m - 1, d);
      if (next < today) next = new Date(thisYear + 1, m - 1, d);
      const days = Math.round((next.getTime() - today.getTime()) / 86400000);
      if (days < 0 || days > 30) return null;
      const age = next.getFullYear() - y;
      return { name: p.name, date: `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}`, age, days };
    }).filter((b): b is { name: string; date: string; age: number; days: number } => b !== null).sort((a, b) => a.days - b.days);

    const todaySessions = agendamentos.filter((a) => a.date === TODAY_ISO).sort((a, b) => a.start.localeCompare(b.start));

    return { receitaMes, weekTotal: weekSessions.length, weekAgendadas, pendencias, pendentesFinCount: pendentesFin.length, faltasCount: faltas.length, bdays, todaySessions };
  }, [financeiro, agendamentos, patients]);

  return (
    <div>
      <TopBar subtitle={dayBR_weekday(TODAY_ISO)} title="Olá, Alexandra" right={<Badge tone="gold">CRP 10/09623 AP</Badge>} />

      <div className="cx-grid-4" style={{ marginBottom: 18 }}>
        <Card hoverable onClick={() => onNav("financeiro")}>
          <Eyebrow>Receita do mês</Eyebrow>
          <div className="cx-display cx-num" style={{ fontSize: 24, fontWeight: 600 }}>{money(stats.receitaMes)}</div>
          <div style={{ fontSize: 12, color: T.muted, marginTop: 4 }}>Pagamentos recebidos em {MONTH_PT[new Date(TODAY_ISO + "T00:00:00").getMonth()]}</div>
        </Card>
        <Card hoverable onClick={() => onNav("agenda")}>
          <Eyebrow>Sessões da semana</Eyebrow>
          <div className="cx-display" style={{ fontSize: 24, fontWeight: 600 }}>{stats.weekTotal}</div>
          <div style={{ fontSize: 12, color: T.muted, marginTop: 4 }}>{stats.weekAgendadas} agendadas · seg a dom</div>
        </Card>
        <Card hoverable onClick={() => onNav("produtividade")}>
          <Eyebrow>Tarefas</Eyebrow>
          <div className="cx-display" style={{ fontSize: 24, fontWeight: 600 }}>0</div>
          <div style={{ fontSize: 12, color: T.muted, marginTop: 4 }}>Para hoje ou atrasadas</div>
        </Card>
        <Card hoverable onClick={() => onNav("financeiro")}>
          <Eyebrow>Pendências</Eyebrow>
          <div className="cx-display" style={{ fontSize: 24, fontWeight: 600, color: T.rust }}>{stats.pendencias}</div>
          <div style={{ fontSize: 12, color: T.muted, marginTop: 4 }}>{stats.pendentesFinCount} a receber · {stats.faltasCount} faltas</div>
        </Card>
      </div>

      <div className="cx-grid-main">
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <Card>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <div className="cx-display" style={{ fontSize: 17, fontWeight: 600 }}>Agenda do dia</div>
                <div style={{ fontSize: 12, color: T.muted }}>{stats.todaySessions.length} sessões agendadas</div>
              </div>
              <GhostButton onClick={() => onNav("agenda")}>Ver completa</GhostButton>
            </div>
            <div style={{ position: "relative", paddingLeft: 6 }}>
              <div style={{ position: "absolute", left: 68, top: 6, bottom: 6, width: 1, background: T.hair }} />
              {stats.todaySessions.map((s) => (
                <div key={s.id} style={{ display: "flex", gap: 16, alignItems: "center", padding: "10px 0" }}>
                  <div style={{ width: 60, fontSize: 12, color: T.muted, textAlign: "right", flexShrink: 0 }}>{s.start}</div>
                  <div style={{ width: 9, height: 9, borderRadius: "50%", background: T[agendaStatusTone(s.status)], flexShrink: 0, zIndex: 1, border: `2px solid ${T.card}`, boxShadow: `0 0 0 1px ${T.hair}` }} />
                  <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                      <Avatar name={s.patient} size={28} />
                      <div style={{ fontSize: 13.5 }}>{s.patient}</div>
                    </div>
                    <Badge tone={agendaStatusTone(s.status)}>{s.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <Card>
            <div className="cx-display" style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>Notificações</div>
            <div style={{ textAlign: "center", padding: "18px 6px" }}>
              <div style={{ fontSize: 26, marginBottom: 6 }}>🎉</div>
              <div style={{ fontSize: 13.5 }}>Tudo em dia!</div>
              <div style={{ fontSize: 12, color: T.muted }}>Nenhum alerta pendente.</div>
            </div>
          </Card>

          <Card>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div className="cx-display" style={{ fontSize: 16, fontWeight: 600 }}>Aniversários</div>
              <span style={{ fontSize: 11, color: T.muted }}>Próximos 30 dias</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {stats.bdays.length === 0 && <div style={{ fontSize: 12.5, color: T.muted }}>Nenhum aniversário nos próximos 30 dias.</div>}
              {stats.bdays.map((b) => (
                <div key={b.name} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 32, height: 32, borderRadius: "50%", background: T.amberTint, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Cake size={15} color={T.amber} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13 }}>{b.name}</div>
                    <div style={{ fontSize: 11.5, color: T.muted }}>{b.date} · faz {b.age} anos</div>
                  </div>
                  <Badge tone="amber">{b.days === 0 ? "Hoje" : `Em ${b.days} dias`}</Badge>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <div className="cx-display" style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>Ações rápidas</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <GoldButton icon={CalendarPlus} style={{ justifyContent: "flex-start" }} onClick={openAppointmentModal}>Agendar sessão</GoldButton>
              <GhostButton icon={UserPlus} style={{ justifyContent: "flex-start" }} onClick={openPatientModal}>Novo paciente</GhostButton>
              <GhostButton icon={Receipt} style={{ justifyContent: "flex-start" }} onClick={openTransactionModal}>Lançar pagamento</GhostButton>
              <GhostButton icon={FilePlus2} style={{ justifyContent: "flex-start" }} onClick={() => onNav("documentos")}>Gerar documento</GhostButton>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

/* ----------------------------- Agenda ----------------------------- */
const HOURS = ["08:00","09:00","10:00","11:00","12:00","13:00","14:00","15:00","16:00","17:00","18:00"];

const WEEKDAY_FULL_PT = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];

function modalityLabel(modality: string | null) {
  return modality === "presencial" ? "Presencial" : "Online";
}

function ReagendarForm({ session, onBack, onSubmit }: {
  session: Appointment; onBack: () => void;
  onSubmit: (v: { applyTo: "uma" | "recorrencia"; newDate: string; start: string; end: string; modality: string; reason: string }) => void;
}) {
  const [applyTo, setApplyTo] = useState<"uma" | "recorrencia">("uma");
  const [newDate, setNewDate] = useState("");
  const [start, setStart] = useState(session.start);
  const [end, setEnd] = useState(session.end);
  const [modality, setModality] = useState(modalityLabel(session.modality));
  const [reason, setReason] = useState("");
  const canSave = newDate && start && end;

  return (
    <div>
      <div style={{ fontSize: 13.5, marginBottom: 2 }}>{session.start} – {session.end}</div>
      <div style={{ fontSize: 12, color: T.muted, marginBottom: 16 }}>{modalityLabel(session.modality)}</div>

      <label style={{ fontSize: 12.5, color: T.inkSoft, display: "block", marginBottom: 6 }}>Aplicar a</label>
      <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 14 }}>
        <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, cursor: "pointer" }}>
          <input type="radio" checked={applyTo === "uma"} onChange={() => setApplyTo("uma")} /> Só este agendamento
        </label>
        <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, cursor: "pointer" }}>
          <input type="radio" checked={applyTo === "recorrencia"} onChange={() => setApplyTo("recorrencia")} /> Este e os próximos da recorrência
        </label>
      </div>

      <div style={{ fontSize: 12, color: T.muted, marginBottom: 16, padding: 10, borderRadius: 8, background: T.cream }}>
        A sessão atual será marcada como reagendada (sem cobrança) e uma nova será criada na data escolhida.
      </div>

      <TextInput label="Nova data *" type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} />
      <div className="cx-grid-2">
        <SelectInput label="Início *" value={start} onChange={(e) => setStart(e.target.value)} options={TIME_OPTIONS} />
        <SelectInput label="Término *" value={end} onChange={(e) => setEnd(e.target.value)} options={TIME_OPTIONS} />
      </div>
      <SelectInput label="Como será" value={modality} onChange={(e) => setModality(e.target.value)} options={["Presencial", "Online"]} />
      <TextInput label="Motivo (opcional)" value={reason} onChange={(e) => setReason(e.target.value)} />

      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <GoldButton disabled={!canSave} onClick={() => onSubmit({ applyTo, newDate, start, end, modality, reason })}>Reagendar</GoldButton>
        <GhostButton onClick={onBack}>Voltar</GhostButton>
      </div>
    </div>
  );
}

function DesmarcarForm({ patientValue, hasVinculo, onBack, onSubmit }: {
  patientValue: number | null; hasVinculo: boolean; onBack: () => void;
  onSubmit: (v: { reason: string; manterCobranca: boolean; valor: number }) => void;
}) {
  const [reason, setReason] = useState("");
  const [manterCobranca, setManterCobranca] = useState<"nao" | "sim" | null>(null);
  const [valor, setValor] = useState(patientValue != null ? String(patientValue) : "");
  const canSave = reason.trim() && manterCobranca && (manterCobranca === "nao" || Number(valor) > 0);

  return (
    <div>
      <TextInput label="Motivo da desmarcação *" value={reason} onChange={(e) => setReason(e.target.value)} />

      <label style={{ fontSize: 12.5, color: T.inkSoft, display: "block", marginBottom: 6 }}>Vai gerar cobrança mesmo assim? *</label>
      <div style={{ fontSize: 11.5, color: T.muted, marginBottom: 10 }}>Se mantiver, criamos uma cobrança pendente no financeiro com o valor informado.</div>
      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        <TypeCard selected={manterCobranca === "nao"} onClick={() => setManterCobranca("nao")} label="Não, sem cobrança" desc="" tone="receita" />
        <TypeCard selected={manterCobranca === "sim"} onClick={() => setManterCobranca("sim")} label="Sim, manter cobrança" desc="" tone="despesa" />
      </div>
      {manterCobranca === "sim" && hasVinculo && (
        <div style={{ display: "flex", gap: 8, padding: 10, borderRadius: 8, background: T.rustTint, marginBottom: 14 }}>
          <AlertCircle size={14} color={T.rust} style={{ flexShrink: 0, marginTop: 1 }} />
          <div style={{ fontSize: 11.5 }}>
            Esta cobrança será uma transação nova e independente — a transação já vinculada a esta sessão não será alterada.
          </div>
        </div>
      )}
      {manterCobranca === "sim" && (
        <TextInput label="Valor (R$) *" type="number" min="0" step="0.01" value={valor} onChange={(e) => setValor(e.target.value)} />
      )}

      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <GoldButton disabled={!canSave} onClick={() => onSubmit({ reason, manterCobranca: manterCobranca === "sim", valor: Number(valor) || 0 })}>Desmarcar</GoldButton>
        <GhostButton onClick={onBack}>Voltar</GhostButton>
      </div>
    </div>
  );
}

function SessionActionModal({
  session, patientValue, agendamentos, onClose, onNavigateToPatient,
  onIniciar, onConfirmar, onMarcarFalta, onReagendar, onDesmarcar, onExcluirOne, onExcluirRecorrencia,
}: {
  session: Appointment; patientValue: number | null; agendamentos: Appointment[]; onClose: () => void;
  onNavigateToPatient: (patientId: string | null) => void;
  onIniciar: () => void; onConfirmar: () => void; onMarcarFalta: () => void;
  onReagendar: (v: { applyTo: "uma" | "recorrencia"; newDate: string; start: string; end: string; modality: string; reason: string }) => void;
  onDesmarcar: (v: { reason: string; manterCobranca: boolean; valor: number }) => void;
  onExcluirOne: () => void; onExcluirRecorrencia: () => void;
}) {
  const [screen, setScreen] = useState<"menu" | "reagendar" | "desmarcar" | "confirmarExcluirUma" | "confirmarExcluirRecorrencia" | "confirmarReagendarComVinculo" | "confirmarDesmarcarComVinculo">("menu");

  const previousSession = useMemo(() => {
    return agendamentos
      .filter((a) => a.patientId != null && a.patientId === session.patientId && a.date < session.date && a.status === "Concluído")
      .sort((a, b) => b.date.localeCompare(a.date))[0];
  }, [agendamentos, session]);

  // P0.1 (docs/domain-model.md §2): excluir sessão/recorrência com vínculo
  // financeiro nunca acontece direto — precisa de confirmação explícita
  // primeiro, sem tomar nenhuma decisão financeira automática.
  const seriesAtivaRecorrencia = useMemo(() => activeSeriesSessions(agendamentos, session), [agendamentos, session]);
  const recorrenciaTemVinculoFinanceiro = seriesAtivaRecorrencia.some((a) => a.transactionId != null);

  const weekdayFull = WEEKDAY_FULL_PT[new Date(session.date + "T00:00:00").getDay()];
  const canIniciar = isSessionActive(session.status);
  const canConfirmar = session.status === "Agendado";
  const canFalta = canMarcarFalta(session);
  const canCancelarOuReagendar = isSessionActive(session.status);

  return (
    <Modal title={session.patient} onClose={onClose} width={480}>
      <div style={{ marginBottom: 4 }}><Badge tone={agendaStatusTone(session.status)}>{session.status}</Badge></div>
      <div style={{ fontSize: 14, marginTop: 10, display: "flex", alignItems: "center", gap: 6 }}>
        {session.start} – {session.end}
        <span style={{ color: T.muted, fontWeight: 400 }}>· {modalityLabel(session.modality)}</span>
      </div>
      <div style={{ fontSize: 12.5, color: T.muted, marginTop: 2, textTransform: "capitalize" }}>{weekdayFull}, {dateBR(session.date)}</div>

      {session.cancelReason && (
        <div style={{ fontSize: 12.5, color: T.rust, marginTop: 10, display: "flex", gap: 6 }}>
          <AlertCircle size={14} style={{ flexShrink: 0, marginTop: 1 }} /> {session.cancelReason}
        </div>
      )}
      {session.notes && <div style={{ fontSize: 12.5, color: T.inkSoft, marginTop: 10, background: T.cream, padding: 10, borderRadius: 8 }}>{session.notes}</div>}

      <div style={{ fontSize: 12.5, color: T.muted, marginTop: 14, paddingTop: 14, borderTop: `1px solid ${T.hair}` }}>
        {previousSession ? `Sessão anterior: ${dateBR(previousSession.date)}` : "Nenhuma sessão anterior registrada"}
      </div>

      {screen === "menu" && (
        <>
          {(canIniciar || canConfirmar || canFalta) && (
            <div style={{ display: "flex", gap: 8, marginTop: 16, flexWrap: "wrap" }}>
              {canIniciar && <GoldButton icon={Play} onClick={onIniciar}>Iniciar sessão</GoldButton>}
              {canConfirmar && <GhostButton icon={Check} onClick={onConfirmar}>Confirmar sessão</GhostButton>}
              {canFalta && <GhostButton icon={AlertCircle} onClick={onMarcarFalta}>Marcar falta</GhostButton>}
              <GhostButton icon={Users} onClick={() => onNavigateToPatient(session.patientId)}>Ver paciente</GhostButton>
            </div>
          )}
          {!(canIniciar || canConfirmar || canFalta) && (
            <div style={{ marginTop: 16 }}>
              <GhostButton icon={Users} onClick={() => onNavigateToPatient(session.patientId)}>Ver paciente</GhostButton>
            </div>
          )}

          <div style={{ fontSize: 13.5, margin: "18px 0 10px" }}>O que você quer fazer com este agendamento?</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {canCancelarOuReagendar ? (
              <>
                <button onClick={() => (session.transactionId ? setScreen("confirmarReagendarComVinculo") : setScreen("reagendar"))} className="cx-focus cx-card-hover" style={{ textAlign: "left", padding: "12px 14px", borderRadius: 10, border: `1px solid ${T.hair}`, background: "transparent", cursor: "pointer" }}>
                  <div style={{ fontSize: 13.5, fontWeight: 500 }}>Reagendar</div>
                  <div style={{ fontSize: 11.5, color: T.muted, marginTop: 2 }}>Marca a nova data e move a sessão (sem cobrança)</div>
                </button>
                <button onClick={() => (session.transactionId ? setScreen("confirmarDesmarcarComVinculo") : setScreen("desmarcar"))} className="cx-focus cx-card-hover" style={{ textAlign: "left", padding: "12px 14px", borderRadius: 10, border: `1px solid ${T.hair}`, background: "transparent", cursor: "pointer" }}>
                  <div style={{ fontSize: 13.5, fontWeight: 500 }}>Desmarcar com motivo</div>
                  <div style={{ fontSize: 11.5, color: T.muted, marginTop: 2 }}>Mantém o histórico marcado como cancelado</div>
                </button>
              </>
            ) : (
              <div style={{ fontSize: 12, color: T.muted, padding: "4px 2px 8px" }}>
                Esta sessão já está {session.status.toLowerCase()} — reagendar e desmarcar não estão mais disponíveis pra ela.
              </div>
            )}
            <button onClick={() => (session.transactionId ? setScreen("confirmarExcluirUma") : onExcluirOne())} className="cx-focus cx-card-hover" style={{ textAlign: "left", padding: "12px 14px", borderRadius: 10, border: `1px solid ${T.rustTint}`, background: "transparent", cursor: "pointer" }}>
              <div style={{ fontSize: 13.5, fontWeight: 500, color: T.rust }}>Excluir agendamento</div>
              <div style={{ fontSize: 11.5, color: T.muted, marginTop: 2 }}>Remove da agenda (pode ser restaurado depois, se necessário)</div>
            </button>
            <button onClick={() => (recorrenciaTemVinculoFinanceiro ? setScreen("confirmarExcluirRecorrencia") : onExcluirRecorrencia())} className="cx-focus cx-card-hover" style={{ textAlign: "left", padding: "12px 14px", borderRadius: 10, border: `1px solid ${T.rustTint}`, background: "transparent", cursor: "pointer" }}>
              <div style={{ fontSize: 13.5, fontWeight: 500, color: T.rust }}>Excluir recorrência</div>
              <div style={{ fontSize: 11.5, color: T.muted, marginTop: 2 }}>Remove as próximas sessões ativas da série (Concluídas, Canceladas, Reagendadas e Faltas ficam no histórico)</div>
            </button>
          </div>
          <GhostButton onClick={onClose} style={{ marginTop: 14 }}>Voltar</GhostButton>
        </>
      )}

      {screen === "confirmarExcluirUma" && (
        <ConfirmScreen icon={Trash2} confirmLabel="Excluir mesmo assim" onConfirm={onExcluirOne} onCancel={() => setScreen("menu")}>
          Esta sessão possui vínculo financeiro (recebimento ou pacote). Excluir vai gerar uma pendência que vai precisar ser resolvida depois — o vínculo não é desfeito automaticamente.
        </ConfirmScreen>
      )}

      {screen === "confirmarExcluirRecorrencia" && (
        <ConfirmScreen icon={Trash2} confirmLabel="Excluir mesmo assim" onConfirm={onExcluirRecorrencia} onCancel={() => setScreen("menu")}>
          Uma ou mais sessões ativas desta recorrência possuem vínculo financeiro. Excluir vai gerar pendências que vão precisar ser resolvidas depois — os vínculos não são desfeitos automaticamente.
        </ConfirmScreen>
      )}

      {screen === "confirmarReagendarComVinculo" && (
        <ConfirmScreen confirmLabel="Continuar" destructive={false} onConfirm={() => setScreen("reagendar")} onCancel={() => setScreen("menu")}>
          Esta sessão possui vínculo financeiro. Reagendar não altera esse vínculo automaticamente — a sessão atual continuará vinculada à mesma transação, e a nova sessão criada pelo reagendamento nasce sem nenhum vínculo financeiro.
        </ConfirmScreen>
      )}

      {screen === "confirmarDesmarcarComVinculo" && (
        <ConfirmScreen confirmLabel="Continuar" destructive={false} onConfirm={() => setScreen("desmarcar")} onCancel={() => setScreen("menu")}>
          Esta sessão possui vínculo financeiro. Desmarcar não remove esse vínculo automaticamente — a transação já vinculada continuará vinculada à sessão original. Se você escolher &quot;Sim, manter cobrança&quot; no próximo passo, uma transação nova e independente será criada.
        </ConfirmScreen>
      )}

      {screen === "reagendar" && <ReagendarForm session={session} onBack={() => setScreen("menu")} onSubmit={onReagendar} />}
      {screen === "desmarcar" && <DesmarcarForm patientValue={patientValue} hasVinculo={session.transactionId != null} onBack={() => setScreen("menu")} onSubmit={onDesmarcar} />}
    </Modal>
  );
}

type NewEventOccurrence = { patientId: string | null; date: string; start: string; end: string; modality: string };

function NewEventModal({ patients, onClose, onSave }: {
  patients: Patient[];
  onClose: () => void;
  onSave: (occurrences: NewEventOccurrence[]) => void;
}) {
  const [patientId, setPatientId] = useState<string | null>(null);
  const [date, setDate] = useState(TODAY_ISO);
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("10:00");
  const [modality, setModality] = useState("Online");
  const [recorrencia, setRecorrencia] = useState("Nenhuma");
  const [repetirAte, setRepetirAte] = useState("");

  const canSave = patientId != null && !!date && !!start && !!end;

  const gerarOcorrencias = (): { date: string }[] => {
    const ocorrencias = [{ date }];
    if (recorrencia === "Nenhuma") return ocorrencias;
    const stepDays = recorrencia === "Semanal" ? 7 : 14;
    const maxOcorrencias = recorrencia === "Semanal" ? 52 : 26; // ~1 ano, teto de segurança
    let cursor = new Date(date + "T00:00:00");
    for (let i = 1; i < maxOcorrencias; i++) {
      cursor = new Date(cursor);
      cursor.setDate(cursor.getDate() + stepDays);
      const iso = cursor.toISOString().slice(0, 10);
      if (repetirAte && iso > repetirAte) break;
      ocorrencias.push({ date: iso });
    }
    return ocorrencias;
  };

  const handleSave = () => {
    if (!canSave) return;
    const modalityDb = modality === "Presencial" ? "presencial" : "online";
    const ocorrencias = gerarOcorrencias();
    onSave(ocorrencias.map((o) => ({ patientId, date: o.date, start, end, modality: modalityDb })));
    onClose();
  };

  return (
    <Modal title="Novo evento" onClose={onClose} width={480}>
      <SelectInput
        label="Paciente *"
        value={patientId ?? ""}
        onChange={(e) => setPatientId(e.target.value || null)}
        options={[{ value: "", label: "Selecione um paciente" }, ...patients.map((p) => ({ value: p.id, label: patientOptionLabel(p, patients) }))]}
      />
      <TextInput label="Data *" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      <div className="cx-grid-2">
        <SelectInput label="Início *" value={start} onChange={(e) => setStart(e.target.value)} options={TIME_OPTIONS} />
        <SelectInput label="Fim *" value={end} onChange={(e) => setEnd(e.target.value)} options={TIME_OPTIONS} />
      </div>
      <SelectInput label="Local" value={modality} onChange={(e) => setModality(e.target.value)} options={["Online", "Presencial"]} />
      <SelectInput label="Recorrência" value={recorrencia} onChange={(e) => setRecorrencia(e.target.value)} options={["Nenhuma", "Semanal", "Quinzenal"]} />
      {recorrencia !== "Nenhuma" && (
        <TextInput label="Repetir até (opcional)" type="date" value={repetirAte} onChange={(e) => setRepetirAte(e.target.value)}
          hint="Se deixar em branco, criamos as sessões por cerca de 1 ano." />
      )}
      <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
        <GoldButton icon={CalendarPlus} disabled={!canSave} onClick={handleSave}>Criar</GoldButton>
        <GhostButton onClick={onClose}>Cancelar</GhostButton>
      </div>
    </Modal>
  );
}

function Agenda({ agendamentos, setAgendamentos, loaded, patients, setTransactions, onNavigateToPatient, openAppointmentModal }: {
  agendamentos: Appointment[]; setAgendamentos: React.Dispatch<React.SetStateAction<Appointment[]>>; loaded: boolean;
  patients: Patient[]; setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
  onNavigateToPatient: (patientId: string | null) => void; openAppointmentModal: () => void;
}) {
  const [view, setView] = useState("Dia");
  const [actionSession, setActionSession] = useState<Appointment | null>(null);
  const [selectedDay, setSelectedDay] = useState(TODAY_ISO);

  const daySessions = useMemo(
    () => agendamentos.filter((a) => a.date === selectedDay).sort((a, b) => a.start.localeCompare(b.start)),
    [agendamentos, selectedDay]
  );

  const shiftDay = (delta: number) => {
    const d = new Date(selectedDay + "T00:00:00");
    d.setDate(d.getDate() + delta);
    setSelectedDay(d.toISOString().slice(0, 10));
  };

  const handleIniciar = () => {
    if (!actionSession) return;
    if (!isSessionActive(actionSession.status)) { setActionSession(null); return; }
    const id = actionSession.id;
    setAgendamentos((prev) => prev.map((a) => (a.id === id ? { ...a, status: "Concluído" } : a)));
    updateAppointment(id, { status: "Concluído" }).catch(() => {});
    setActionSession(null);
  };

  const handleConfirmar = () => {
    if (!actionSession) return;
    if (actionSession.status !== "Agendado") { setActionSession(null); return; }
    const id = actionSession.id;
    setAgendamentos((prev) => prev.map((a) => (a.id === id ? { ...a, status: "Confirmado" } : a)));
    updateAppointment(id, { status: "Confirmado" }).catch(() => {});
    setActionSession(null);
  };

  const handleMarcarFalta = () => {
    if (!actionSession) return;
    if (!canMarcarFalta(actionSession)) { setActionSession(null); return; }
    const id = actionSession.id;
    setAgendamentos((prev) => prev.map((a) => (a.id === id ? { ...a, status: "Falta" } : a)));
    updateAppointment(id, { status: "Falta" }).catch(() => {});
    setActionSession(null);
  };

  const handleExcluirOne = () => {
    if (!actionSession) return;
    const id = actionSession.id;
    setAgendamentos((prev) => prev.filter((a) => a.id !== id));
    deleteAppointment(id).catch(() => {});
    setActionSession(null);
  };

  const handleExcluirRecorrencia = () => {
    if (!actionSession) return;
    const ids = activeSeriesSessions(agendamentos, actionSession).map((a) => a.id);
    setAgendamentos((prev) => prev.filter((a) => !ids.includes(a.id)));
    deleteAppointmentsByIds(ids).catch(() => {});
    setActionSession(null);
  };

  const handleReagendar = async (v: { applyTo: "uma" | "recorrencia"; newDate: string; start: string; end: string; modality: string; reason: string }) => {
    if (!actionSession) return;
    if (!isSessionActive(actionSession.status)) { setActionSession(null); return; }
    const session = actionSession;
    const notes = v.reason ? `Reagendada: ${v.reason}` : "Reagendada";
    const modalityDb = v.modality === "Presencial" ? "presencial" : "online";
    setActionSession(null);

    setAgendamentos((prev) => prev.map((a) => (a.id === session.id ? { ...a, status: "Reagendada", notes } : a)));
    updateAppointment(session.id, { status: "Reagendada", notes }).catch(() => {});

    if (v.applyTo === "recorrencia") {
      const futureIds = agendamentos
        .filter((a) => sameRecurrenceSeries(a, session) && a.id !== session.id && a.date > session.date)
        .map((a) => a.id);
      if (futureIds.length) {
        setAgendamentos((prev) => prev.map((a) => (futureIds.includes(a.id) ? { ...a, start: v.start, end: v.end, modality: modalityDb } : a)));
        updateAppointmentsByIds(futureIds, { start: v.start, end: v.end, modality: modalityDb }).catch(() => {});
      }
    }

    try {
      const created = await insertAppointment({
        patientId: session.patientId, date: v.newDate, start: v.start, end: v.end, modality: modalityDb, status: "Agendado",
      });
      setAgendamentos((prev) => [...prev, created]);
    } catch {
      // falha silenciosa: a sessão original já foi marcada como reagendada
    }
  };

  const handleDesmarcar = async (v: { reason: string; manterCobranca: boolean; valor: number }) => {
    if (!actionSession) return;
    if (!isSessionActive(actionSession.status)) { setActionSession(null); return; }
    const session = actionSession;
    setActionSession(null);

    setAgendamentos((prev) => prev.map((a) => (a.id === session.id ? { ...a, status: "Cancelado", cancelReason: v.reason } : a)));
    updateAppointment(session.id, { status: "Cancelado", cancelReason: v.reason }).catch(() => {});

    if (v.manterCobranca && v.valor > 0) {
      try {
        const inserted = await insertTransaction({
          type: "receita",
          category: "Sessão / Atendimento",
          context: null,
          date: TODAY_ISO,
          label: session.patient,
          note: `Cobrança mantida — falta em ${dateBR(session.date)} (${v.reason})`,
          value: v.valor,
          method: "-",
          status: "Pendente",
          attachments: [],
          patientId: session.patientId,
        });
        setTransactions((prev) => [inserted, ...prev]);
      } catch {
        // falha silenciosa: a sessão já foi desmarcada mesmo se a cobrança não gravar
      }
    }
  };

  return (
    <div>
      <TopBar subtitle={selectedDay === TODAY_ISO ? "Hoje" : dayBR_weekday(selectedDay)} title="Agenda" right={
        <>
          {["Dia", "Semana", "Mês"].map((v) => (
            <button key={v} onClick={() => setView(v)} className="cx-focus cx-btn" style={{ border: `1px solid ${T.hair}`, background: view === v ? T.ctaBg : "transparent", color: view === v ? T.ctaText : T.inkSoft, borderRadius: 9, padding: "8px 15px", fontSize: 13, fontFamily: "Jost", cursor: "pointer" }}>{v}</button>
          ))}
          <GoldButton icon={CalendarPlus} onClick={openAppointmentModal}>Novo evento</GoldButton>
        </>
      } />

      {!loaded ? <LoadingBlock label="Carregando agenda..." /> : (
        <>
          {view === "Dia" && (
            <Card style={{ padding: 0, overflow: "hidden" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: `1px solid ${T.hair}` }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <GhostButton icon={ChevronLeft} style={{ padding: 8 }} onClick={() => shiftDay(-1)} />
                  <div className="cx-display" style={{ fontSize: 16, fontWeight: 600 }}>{selectedDay === TODAY_ISO ? "Hoje · " : ""}{dayBR_weekday(selectedDay)}</div>
                  <GhostButton icon={ChevronRight} style={{ padding: 8 }} onClick={() => shiftDay(1)} />
                </div>
                <GhostButton>Conectar Google</GhostButton>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "70px 1fr" }}>
                <div style={{ borderRight: `1px solid ${T.hair}` }}>
                  {HOURS.map((h) => <div key={h} style={{ height: 64, fontSize: 11.5, color: T.muted, padding: "6px 10px", borderBottom: `1px solid ${T.hair}` }}>{h}</div>)}
                </div>
                <div style={{ position: "relative" }}>
                  {HOURS.map((h) => <div key={h} style={{ height: 64, borderBottom: `1px solid ${T.hair}` }} />)}
                  {daySessions.map((s) => {
                    const startH = parseInt(s.start.split(":")[0], 10);
                    const startM = parseInt(s.start.split(":")[1], 10);
                    const top = (startH - 8) * 64 + (startM / 60) * 64 + 2;
                    const tone = agendaStatusTone(s.status);
                    const bg = tone === "rust" ? T.rustTint : tone === "sage" ? T.sageTint : tone === "muted" ? T.mutedTint : T.goldTint;
                    const bd = tone === "rust" ? T.rust : tone === "sage" ? T.sage : tone === "muted" ? T.muted : T.gold;
                    return (
                      <div key={s.id} onClick={() => setActionSession(s)} className="cx-card-hover" style={{ position: "absolute", top, left: 12, right: 12, height: 58, borderRadius: 9, background: bg, borderLeft: `3px solid ${bd}`, padding: "7px 12px", display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer" }}>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 500 }}>{s.patient}</div>
                          <div style={{ fontSize: 11.5, color: T.inkSoft }}>{s.start} – {s.end}</div>
                        </div>
                        <Badge tone={tone}>{s.status}</Badge>
                      </div>
                    );
                  })}
                  {daySessions.length === 0 && (
                    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: T.muted, fontSize: 13 }}>Nenhuma sessão neste dia.</div>
                  )}
                </div>
              </div>
            </Card>
          )}

          {view === "Semana" && <WeekView agendamentos={agendamentos} selectedDay={selectedDay} onPickDay={(d) => { setSelectedDay(d); setView("Dia"); }} onDetail={setActionSession} />}
          {view === "Mês" && <MonthView agendamentos={agendamentos} selectedDay={selectedDay} onPickDay={(d) => { setSelectedDay(d); setView("Dia"); }} />}
        </>
      )}

      {actionSession && (
        <SessionActionModal
          session={actionSession}
          patientValue={patients.find((p) => p.id === actionSession.patientId)?.value ?? null}
          agendamentos={agendamentos}
          onClose={() => setActionSession(null)}
          onNavigateToPatient={onNavigateToPatient}
          onIniciar={handleIniciar}
          onConfirmar={handleConfirmar}
          onMarcarFalta={handleMarcarFalta}
          onReagendar={(v) => void handleReagendar(v)}
          onDesmarcar={(v) => void handleDesmarcar(v)}
          onExcluirOne={handleExcluirOne}
          onExcluirRecorrencia={handleExcluirRecorrencia}
        />
      )}
    </div>
  );
}

function dayBR_weekday(iso: string) {
  const d = new Date(iso + "T00:00:00");
  const wd = ["domingo","segunda-feira","terça-feira","quarta-feira","quinta-feira","sexta-feira","sábado"][d.getDay()];
  return `${wd}, ${d.getDate()} de ${MONTH_PT[d.getMonth()]} de ${d.getFullYear()}`;
}

function WeekView({ agendamentos, selectedDay, onPickDay, onDetail }: {
  agendamentos: Appointment[]; selectedDay: string; onPickDay: (d: string) => void; onDetail: (s: Appointment) => void;
}) {
  const { start } = isoWeekRange(selectedDay);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start + "T00:00:00");
    d.setDate(d.getDate() + i);
    return d.toISOString().slice(0, 10);
  });
  return (
    <Card style={{ padding: 0, overflow: "hidden" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)" }}>
        {days.map((iso) => {
          const d = new Date(iso + "T00:00:00");
          const sessions = agendamentos.filter((a) => a.date === iso).sort((a, b) => a.start.localeCompare(b.start));
          const isToday = iso === TODAY_ISO;
          return (
            <div key={iso} className="cx-daycell" onClick={() => onPickDay(iso)} style={{ borderRight: `1px solid ${T.hair}`, padding: 12, minHeight: 220, background: isToday ? T.goldTint : "transparent" }}>
              <div style={{ textAlign: "center", marginBottom: 8 }}>
                <div style={{ fontSize: 10.5, color: T.muted, textTransform: "uppercase" }}>{["dom","seg","ter","qua","qui","sex","sáb"][d.getDay()]}</div>
                <div className="cx-display" style={{ fontSize: 16, fontWeight: 600, color: isToday ? T.goldDeep : T.ink }}>{d.getDate()}</div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                {sessions.slice(0, 4).map((s) => (
                  <div key={s.id} onClick={(e) => { e.stopPropagation(); onDetail(s); }} style={{ fontSize: 10.8, padding: "4px 6px", borderRadius: 6, background: T.card, border: `1px solid ${T.hair}`, cursor: "pointer" }}>
                    <div style={{ color: T.muted }}>{s.start}</div>
                    <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.patient}</div>
                  </div>
                ))}
                {sessions.length > 4 && <div style={{ fontSize: 10.5, color: T.muted, textAlign: "center" }}>+{sessions.length - 4} mais</div>}
                {sessions.length === 0 && <div style={{ fontSize: 10.5, color: T.muted, textAlign: "center" }}>—</div>}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function MonthView({ agendamentos, selectedDay, onPickDay }: { agendamentos: Appointment[]; selectedDay: string; onPickDay: (d: string) => void }) {
  const ref = new Date(selectedDay + "T00:00:00");
  const year = ref.getFullYear(), month = ref.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const startOffset = (firstOfMonth.getDay() + 6) % 7; // make Monday = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const countFor = (d: number) => {
    const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    return agendamentos.filter((a) => a.date === iso).length;
  };

  return (
    <Card style={{ padding: 20 }}>
      <div className="cx-display" style={{ fontSize: 17, fontWeight: 600, marginBottom: 14, textTransform: "capitalize" }}>{MONTH_PT[month]} de {year}</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6, marginBottom: 6 }}>
        {["seg","ter","qua","qui","sex","sáb","dom"].map((w) => <div key={w} style={{ textAlign: "center", fontSize: 10.5, color: T.muted, textTransform: "uppercase" }}>{w}</div>)}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6 }}>
        {cells.map((d, i) => {
          if (d === null) return <div key={i} />;
          const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
          const n = countFor(d);
          const isToday = iso === TODAY_ISO;
          return (
            <div key={i} className="cx-daycell" onClick={() => onPickDay(iso)} style={{ borderRadius: 9, border: `1px solid ${isToday ? T.gold : T.hair}`, padding: "8px 6px", minHeight: 58, background: isToday ? T.goldTint : T.card }}>
              <div className="cx-display" style={{ fontSize: 13, fontWeight: 600, color: isToday ? T.goldDeep : T.ink }}>{d}</div>
              {n > 0 && <Badge tone={isToday ? "gold" : "muted"}>{n} {n > 1 ? "sessões" : "sessão"}</Badge>}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

/* ----------------------------- Pacientes ----------------------------- */
const FREQUENCIAS = ["Selecione", "Semanal", "Quinzenal", "Mensal", "Eventual"];
const GENEROS = ["Selecione", "Masculino", "Feminino", "Outro", "Prefiro não informar"];
const ABORDAGENS_LISTA = [
  "Terapia Cognitivo-Comportamental (TCC)", "Psicanálise", "Terapia de Aceitação e Compromisso (ACT)",
  "Psicologia Analítica (Junguiana)", "Gestalt-terapia", "Abordagem Humanista (Centrada na Pessoa)",
  "Terapia Sistêmica / Familiar", "Análise do Comportamento (Comportamental)", "Fenomenológico-Existencial",
  "Terapias Contextuais", "Neuropsicológica", "Integrativa / Geral", "Outra",
];

function whatsappHref(phone: string | null) {
  if (!phone) return undefined;
  const digits = phone.replace(/\D/g, "");
  return `https://wa.me/${digits}`;
}

function calcAge(birthBR: string | null): number | null {
  if (!birthBR) return null;
  const [d, m, y] = birthBR.split("/").map(Number);
  const today = new Date(TODAY_ISO + "T00:00:00");
  let age = today.getFullYear() - y;
  const hadBirthday = today.getMonth() + 1 > m || (today.getMonth() + 1 === m && today.getDate() >= d);
  if (!hadBirthday) age--;
  return age;
}

function brToISODate(s: string | null): string {
  if (!s) return "";
  const [d, m, y] = s.split("/");
  return `${y}-${m}-${d}`;
}

function DataRow({ label, value }: { label: string; value: React.ReactNode }) {
  if (!value) return null;
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ fontSize: 10.5, color: T.muted, textTransform: "uppercase", letterSpacing: 0.4 }}>{label}</div>
      <div style={{ fontSize: 13.5 }}>{value}</div>
    </div>
  );
}

function DetailSection({ title, onEdit, children }: { title: string; onEdit?: () => void; children: React.ReactNode }) {
  return (
    <div style={{ marginTop: 18, paddingTop: 16, borderTop: `1px solid ${T.hair}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
        <div className="cx-display" style={{ fontSize: 14.5, fontWeight: 600 }}>{title}</div>
        {onEdit && <button onClick={onEdit} className="cx-focus" style={{ background: "none", border: "none", color: T.goldDeep, fontSize: 12, cursor: "pointer", fontFamily: "Jost", fontWeight: 500 }}>Editar cadastro</button>}
      </div>
      <div className="cx-grid-2" style={{ columnGap: 16, rowGap: 0 }}>{children}</div>
    </div>
  );
}

function PatientProfile({ patient, agendamentos, responsaveis, source, canEditNotes, canDelete, onBack, onSaved, onArchived, onDeleted }: {
  patient: Patient; agendamentos: Appointment[]; responsaveis: Guardian[];
  source: PatientSource; canEditNotes: boolean; canDelete: boolean;
  onBack: () => void;
  onSaved: (p: Patient) => void;
  onArchived: (id: string, status: string) => void;
  onDeleted: (id: string) => void;
}) {
  const [editing, setEditing] = useState(false);

  const patientSessions = useMemo(() => agendamentos.filter((a) => a.patientId === patient.id), [agendamentos, patient.id]);
  const primeira = patientSessions.length ? [...patientSessions].sort((a, b) => a.date.localeCompare(b.date))[0] : null;
  const realizadas = patientSessions.filter((a) => a.status === "Concluído").length;
  const responsavel = responsaveis.find((r) => r.patientId === patient.id);

  const toggleStatus = () => onArchived(patient.id, patient.status === "Ativo" ? "Inativo" : "Ativo");

  const handleSave = async (input: PatientWritable) => {
    try {
      const updated = await updatePatient(source, patient.id, input);
      onSaved(updated);
      setEditing(false);
    } catch {
      // falha silenciosa: modal continua aberto se a escrita falhar
    }
  };

  return (
    <div>
      <GhostButton icon={ChevronLeft} onClick={onBack} style={{ marginBottom: 16 }}>Voltar para pacientes</GhostButton>

      <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 4 }}>
        <Avatar name={patient.name} size={52} />
        <div>
          <div className="cx-display" style={{ fontSize: 21, fontWeight: 600 }}>{patient.name}</div>
          <div style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 4 }}>
            <Badge tone={patient.status === "Ativo" ? "sage" : "muted"}>{patient.status}</Badge>
            {(patient.approach || patient.frequency) && (
              <span style={{ fontSize: 12.5, color: T.muted }}>{[patient.approach, patient.frequency].filter(Boolean).join(" · ")}</span>
            )}
          </div>
        </div>
      </div>

      <DetailSection title="Dados pessoais" onEdit={() => setEditing(true)}>
        <DataRow label="Nome completo" value={patient.name} />
        <DataRow label="CPF" value={patient.cpf} />
        <DataRow label="Data de nascimento" value={patient.birth ? `${patient.birth}${calcAge(patient.birth) != null ? ` (${calcAge(patient.birth)} anos)` : ""}` : null} />
        <DataRow label="Gênero" value={patient.gender} />
        <DataRow label="Profissão" value={patient.profession} />
        <DataRow label="Escolaridade" value={patient.education} />
        <DataRow label="E-mail" value={patient.email} />
        <DataRow label="Telefone" value={patient.phone ? <a href={whatsappHref(patient.phone)} target="_blank" rel="noreferrer" style={{ color: T.goldDeep }}>{patient.phone}</a> : null} />
      </DetailSection>

      <DetailSection title="Endereço" onEdit={() => setEditing(true)}>
        <DataRow label="Endereço" value={patient.address} />
      </DetailSection>

      <DetailSection title="Dados clínicos" onEdit={() => setEditing(true)}>
        <DataRow label="Frequência" value={patient.frequency} />
        <DataRow label="Valor da sessão" value={patient.value != null ? money(patient.value) : null} />
        <DataRow label="Abordagem" value={patient.approach} />
        <DataRow label="Início do tratamento" value={patient.treatmentStart} />
      </DetailSection>

      {responsavel && (
        <div style={{ marginTop: 12, padding: 12, borderRadius: 10, background: T.amberTint, display: "flex", alignItems: "flex-start", gap: 9 }}>
          <Heart size={14} color={T.amber} style={{ marginTop: 2, flexShrink: 0 }} />
          <div style={{ fontSize: 12.5 }}>
            <strong>{responsavel.name}</strong>{responsavel.kinship ? ` (${responsavel.kinship})` : ""} — responsável.
            {responsavel.phone && <div style={{ color: T.inkSoft }}>{responsavel.phone}</div>}
          </div>
        </div>
      )}

      {canEditNotes && (
        <DetailSection title="Notas clínicas (sigiloso)" onEdit={() => setEditing(true)}>
          <div style={{ gridColumn: "1 / -1", fontSize: 13, color: patient.notes ? T.ink : T.muted }}>
            {patient.notes || "Nenhuma nota registrada."}
          </div>
        </DetailSection>
      )}

      <div style={{ marginTop: 18, paddingTop: 16, borderTop: `1px solid ${T.hair}` }}>
        <div className="cx-display" style={{ fontSize: 14.5, fontWeight: 600, marginBottom: 10 }}>Sessões</div>
        <div className="cx-grid-2">
          <DataRow label="Primeira sessão" value={primeira ? dateBR(primeira.date) : "Nenhuma sessão"} />
          <DataRow label="Sessões realizadas" value={String(realizadas)} />
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, marginTop: 18 }}>
        <GhostButton icon={Archive} onClick={toggleStatus}>{patient.status === "Ativo" ? "Marcar inativo" : "Reativar"}</GhostButton>
        {canDelete && (
          <GhostButton icon={Trash2} style={{ color: T.rust, borderColor: T.rustTint }} onClick={() => onDeleted(patient.id)}>Excluir</GhostButton>
        )}
      </div>

      {editing && (
        <PatientFormModal
          editingPatient={patient}
          canEditNotes={canEditNotes}
          onClose={() => setEditing(false)}
          onSave={(input) => void handleSave(input)}
        />
      )}
    </div>
  );
}

function Pacientes({ patients, setPatients, loaded, openPatientModal, responsaveis, agendamentos, source, role, openPatientId, onConsumeOpenPatientId }: {
  patients: Patient[]; setPatients: React.Dispatch<React.SetStateAction<Patient[]>>; loaded: boolean;
  openPatientModal: () => void; responsaveis: Guardian[]; agendamentos: Appointment[];
  source: PatientSource; role: ProfileRole | null;
  openPatientId: string | null; onConsumeOpenPatientId: () => void;
}) {
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [lastHandledId, setLastHandledId] = useState<string | null>(null);
  const canEditNotes = role === "psicologa";

  // Ajusta o estado local durante o render (em vez de num efeito) quando a
  // Agenda pede pra abrir um paciente específico — padrão recomendado do
  // React para sincronizar estado a partir de uma mudança de prop.
  if (openPatientId && openPatientId !== lastHandledId) {
    setLastHandledId(openPatientId);
    setOpenId(openPatientId);
    onConsumeOpenPatientId();
  }

  const filtered = useMemo(() => patients.filter((p) => p.name.toLowerCase().includes(q.toLowerCase())), [q, patients]);
  const openPatient = openId ? (patients.find((p) => p.id === openId) ?? null) : null;

  const handleArchive = (id: string, status: string) => {
    setPatients((prev) => prev.map((p) => (p.id === id ? { ...p, status } : p)));
    updatePatient(source, id, { status }).catch(() => {});
  };
  const handleDelete = (id: string) => {
    setPatients((prev) => prev.filter((p) => p.id !== id));
    setOpenId(null);
    deletePatient(id).catch(() => {});
  };
  const handleSaved = (updated: Patient) => {
    setPatients((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  if (openPatient) {
    return (
      <PatientProfile
        patient={openPatient}
        agendamentos={agendamentos}
        responsaveis={responsaveis}
        source={source}
        canEditNotes={canEditNotes}
        canDelete={role === "psicologa"}
        onBack={() => setOpenId(null)}
        onSaved={handleSaved}
        onArchived={handleArchive}
        onDeleted={handleDelete}
      />
    );
  }

  return (
    <div>
      <TopBar subtitle={`${patients.filter((p) => p.status === "Ativo").length} pacientes ativos`} title="Pacientes" right={
        <>
          <GhostButton icon={Upload}>Importar</GhostButton>
          <GhostButton icon={ArrowUpRight}>Gerar link</GhostButton>
          <GoldButton icon={Plus} onClick={openPatientModal}>Novo paciente</GoldButton>
        </>
      } />
      <Card style={{ padding: 0 }}>
        <div style={{ padding: "16px 20px", borderBottom: `1px solid ${T.hair}`, display: "flex", alignItems: "center", gap: 10 }}>
          <Search size={16} color={T.muted} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nome..." className="cx-focus" style={{ border: "none", outline: "none", fontFamily: "Jost", fontSize: 13.5, flex: 1, background: "transparent" }} />
        </div>
        <div className="cx-scroll" style={{ maxHeight: 560, overflowY: "auto" }}>
          {!loaded && <LoadingBlock label="Carregando pacientes..." />}
          {loaded && filtered.map((p, i) => (
            <div key={p.id} onClick={() => setOpenId(p.id)} className="cx-row-hover" style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 20px", cursor: "pointer", borderBottom: i === filtered.length - 1 ? "none" : `1px solid ${T.hair}` }}>
              <Avatar name={p.name} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13.8 }}>{p.name}</div>
                {p.approach && <div style={{ fontSize: 11, color: T.muted, textTransform: "uppercase" }}>{p.approach} {p.frequency ? `· ${p.frequency}` : ""}</div>}
              </div>
              {p.value != null && <div className="cx-num" style={{ fontSize: 12.5, color: T.muted, marginRight: 4 }}>{money(p.value)}</div>}
              <Badge tone={p.status === "Ativo" ? "sage" : "muted"}>{p.status}</Badge>
              <button onClick={(e) => { e.stopPropagation(); setOpenId(p.id); }} className="cx-focus" style={{ background: "none", border: "none", cursor: "pointer", color: T.muted }}><MoreHorizontal size={17} /></button>
            </div>
          ))}
          {loaded && filtered.length === 0 && <div style={{ padding: 30, textAlign: "center", color: T.muted, fontSize: 13.5 }}>Nenhum paciente encontrado.</div>}
        </div>
      </Card>
    </div>
  );
}

function PatientFormModal({ onClose, onSave, editingPatient, canEditNotes }: {
  onClose: () => void;
  onSave: (input: PatientWritable) => void;
  editingPatient?: Patient | null;
  canEditNotes: boolean;
}) {
  const p = editingPatient;
  const [name, setName] = useState(p?.name ?? "");
  const [email, setEmail] = useState(p?.email ?? "");
  const [phone, setPhone] = useState(p?.phone ?? "");
  const [cpf, setCpf] = useState(p?.cpf ?? "");
  const [birth, setBirth] = useState(p?.birth ? brToISODate(p.birth) : "");
  const [gender, setGender] = useState(p?.gender ?? "Selecione");
  const [profession, setProfession] = useState(p?.profession ?? "");
  const [education, setEducation] = useState(p?.education ?? "");
  const [address, setAddress] = useState(p?.address ?? "");
  const [frequency, setFrequency] = useState(p?.frequency ?? "Selecione");
  const [value, setValue] = useState(p?.value != null ? String(p.value) : "");
  const [approach, setApproach] = useState(p?.approach ?? ABORDAGENS_LISTA[0]);
  const [treatmentStart, setTreatmentStart] = useState(p?.treatmentStart ? brToISODate(p.treatmentStart) : "");
  const [notes, setNotes] = useState(p?.notes ?? "");

  const canSave = name.trim().length > 0;

  const handleSave = () => {
    if (!canSave) return;
    const input: PatientWritable = {
      name: name.trim(),
      email: email.trim() || null,
      phone: phone.trim() || null,
      cpf: cpf.trim() || null,
      birthDate: birth || null,
      gender: gender !== "Selecione" ? gender : null,
      profession: profession.trim() || null,
      education: education.trim() || null,
      address: address.trim() || null,
      frequency: frequency !== "Selecione" ? frequency : null,
      value: value ? Number(value) : null,
      approach,
      treatmentStartDate: treatmentStart || null,
    };
    if (canEditNotes) input.notes = notes.trim() || null;
    onSave(input);
  };

  return (
    <Modal title={p ? "Editar paciente" : "Novo paciente"} onClose={onClose} width={560}>
      <div className="cx-display" style={{ fontSize: 15.5, fontWeight: 600, marginBottom: 4 }}>Dados pessoais</div>
      <TextInput label="Nome completo *" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
      <div className="cx-grid-2">
        <TextInput label="E-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <TextInput label="Telefone / WhatsApp" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(00) 00000-0000" />
      </div>
      <div className="cx-grid-2">
        <TextInput label="CPF" value={cpf} onChange={(e) => setCpf(e.target.value)} placeholder="000.000.000-00" />
        <TextInput label="Data de nascimento" type="date" value={birth} onChange={(e) => setBirth(e.target.value)} />
      </div>
      <SelectInput label="Gênero" value={gender} onChange={(e) => setGender(e.target.value)} options={GENEROS} />
      <div className="cx-grid-2">
        <TextInput label="Profissão" value={profession} onChange={(e) => setProfession(e.target.value)} />
        <TextInput label="Escolaridade" value={education} onChange={(e) => setEducation(e.target.value)} />
      </div>

      <div className="cx-display" style={{ fontSize: 15.5, fontWeight: 600, marginTop: 22, paddingTop: 18, borderTop: `1px solid ${T.hair}`, marginBottom: 4 }}>Endereço</div>
      <textarea rows={2} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Rua, número, bairro, cidade/UF, CEP" className="cx-focus" style={{ width: "100%", padding: "10px 13px", borderRadius: 8, border: `1px solid ${T.hair}`, fontFamily: "Jost", fontSize: 13.5, background: T.cream, resize: "vertical", marginBottom: 14 }} />

      <div className="cx-display" style={{ fontSize: 15.5, fontWeight: 600, marginTop: 8, paddingTop: 18, borderTop: `1px solid ${T.hair}`, marginBottom: 4 }}>Dados clínicos</div>
      <SelectInput label="Frequência" value={frequency} onChange={(e) => setFrequency(e.target.value)} options={FREQUENCIAS} />
      <TextInput label="Valor da sessão (R$)" type="number" min="0" step="0.01" value={value} onChange={(e) => setValue(e.target.value)} />
      <SelectInput label="Abordagem clínica" value={approach} onChange={(e) => setApproach(e.target.value)} options={ABORDAGENS_LISTA} />
      <TextInput label="Início do tratamento" type="date" value={treatmentStart} onChange={(e) => setTreatmentStart(e.target.value)} />

      {canEditNotes && (
        <>
          <div className="cx-display" style={{ fontSize: 15.5, fontWeight: 600, marginTop: 8, paddingTop: 18, borderTop: `1px solid ${T.hair}`, marginBottom: 4 }}>Notas clínicas (sigiloso)</div>
          <div style={{ fontSize: 11.5, color: T.muted, marginBottom: 8 }}>Visível só para você — a assistente nunca vê este campo.</div>
          <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="cx-focus" style={{ width: "100%", padding: "10px 13px", borderRadius: 8, border: `1px solid ${T.hair}`, fontFamily: "Jost", fontSize: 13.5, background: T.cream, resize: "vertical", marginBottom: 16 }} />
        </>
      )}

      <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
        <GoldButton icon={UserPlus} disabled={!canSave} onClick={handleSave}>{p ? "Salvar alterações" : "Cadastrar"}</GoldButton>
        <GhostButton onClick={onClose}>Cancelar</GhostButton>
      </div>
    </Modal>
  );
}

/* ----------------------------- Financeiro ----------------------------- */
const CATEGORIAS_RECEITA = ["Sessão / Atendimento", "Supervisão", "Sublocação", "Outro"];
const CATEGORIAS_DESPESA = ["Aluguel", "Contabilidade", "Material de escritório", "Outro", "Receita Federal", "Software / Assinatura", "Sublocação", "Supervisão"];
const CONTEXTOS = ["Sessão avulsa", "Sessão passada", "Sessão futura", "Pacote / mensalidade"];
const METODOS = ["Selecione", "Pix", "Dinheiro", "Cartão de crédito", "Cartão de débito", "Transferência"];
const STATUS_FINANCEIROS = ["Pendente", "Recebido", "Cancelado", "Reembolsado"];

function financeTone(status: string): "sage" | "rust" | "amber" | "muted" {
  if (status === "Recebido") return "sage";
  if (status === "Cancelado") return "rust";
  if (status === "Reembolsado") return "muted";
  return "amber"; // Pendente
}

function SectionHeader({ n, title, desc }: { n: number; title: string; desc?: string }) {
  return (
    <div style={{ display: "flex", gap: 10, marginBottom: 14, marginTop: n === 1 ? 0 : 22 }}>
      <div style={{ width: 22, height: 22, borderRadius: "50%", background: T.goldTint, color: T.goldDeep, fontSize: 11.5, fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1 }}>{n}</div>
      <div>
        <div style={{ fontSize: 13.5, fontWeight: 500 }}>{title}</div>
        {desc && <div style={{ fontSize: 11.5, color: T.muted, marginTop: 1 }}>{desc}</div>}
      </div>
    </div>
  );
}

function TypeCard({ selected, onClick, label, desc, tone }: { selected: boolean; onClick: () => void; label: string; desc: string; tone: "receita" | "despesa" }) {
  const activeColor = tone === "receita" ? T.sage : T.rust;
  const activeTint = tone === "receita" ? T.sageTint : T.rustTint;
  return (
    <button type="button" onClick={onClick} className="cx-focus cx-btn" style={{
      flex: 1, textAlign: "left", padding: "12px 14px", borderRadius: 10, cursor: "pointer",
      border: `1.5px solid ${selected ? activeColor : T.hair}`, background: selected ? activeTint : "transparent",
    }}>
      <div style={{ fontSize: 13.5, fontWeight: 500, color: selected ? activeColor : T.ink }}>{label}</div>
      <div style={{ fontSize: 11.5, color: T.muted, marginTop: 2 }}>{desc}</div>
    </button>
  );
}

function AttachmentsBox({ files, onAdd, onRemove }: { files: File[]; onAdd: (f: File[]) => void; onRemove: (i: number) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ fontSize: 12.5, color: T.inkSoft, display: "block", marginBottom: 6 }}>Anexos</label>
      <div style={{ fontSize: 11.5, color: T.muted, marginBottom: 8 }}>Comprovantes, imagens, PDFs ou documentos do lançamento. Por enquanto só o nome do arquivo fica registrado — envio de verdade pro armazenamento vem numa etapa futura.</div>
      <input ref={inputRef} type="file" multiple style={{ display: "none" }} onChange={(e) => { if (e.target.files) onAdd(Array.from(e.target.files)); e.target.value = ""; }} />
      <GhostButton icon={Plus} onClick={() => inputRef.current?.click()}>Adicionar</GhostButton>
      <div style={{ marginTop: 8 }}>
        {files.length === 0 && <div style={{ fontSize: 12, color: T.muted }}>Nenhum anexo adicionado.</div>}
        {files.map((f, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, padding: "6px 0" }}>
            <FileSignature size={13} color={T.muted} />
            <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name}</span>
            <button onClick={() => onRemove(i)} className="cx-focus" style={{ background: "none", border: "none", cursor: "pointer", color: T.muted }}><X size={13} /></button>
          </div>
        ))}
      </div>
    </div>
  );
}

function Donut({ recebido, receber }: { recebido: number; receber: number }) {
  const total = recebido + receber || 1;
  const pRecebido = (recebido / total) * 100;
  const bg = `conic-gradient(${T.gold} 0 ${pRecebido}%, ${T.amber} ${pRecebido}% 100%)`;
  return (
    <div style={{ position: "relative", width: 132, height: 132, flexShrink: 0 }}>
      <div style={{ width: "100%", height: "100%", borderRadius: "50%", background: bg }} />
      <div style={{ position: "absolute", inset: 14, borderRadius: "50%", background: T.card, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div className="cx-display cx-num" style={{ fontSize: 15, fontWeight: 600 }}>{money(recebido)}</div>
        <div style={{ fontSize: 10, color: T.muted }}>recebido</div>
      </div>
    </div>
  );
}

function Financeiro({ transactions, setTransactions, loaded, openTransactionModal, agendamentos, setAgendamentos }: {
  transactions: Transaction[]; setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>; loaded: boolean;
  openTransactionModal: () => void;
  agendamentos: Appointment[]; setAgendamentos: React.Dispatch<React.SetStateAction<Appointment[]>>;
}) {
  const [statusFilter, setStatusFilter] = useState("Todos");
  const [detailTx, setDetailTx] = useState<Transaction | null>(null);
  const [detailStartAtConfirmarExcluir, setDetailStartAtConfirmarExcluir] = useState(false);
  const monthPrefix = TODAY_ISO.slice(0, 7);
  const monthTx = useMemo(() => transactions.filter((t) => t.date.startsWith(monthPrefix)), [transactions]);
  const isReceita = (t: Transaction) => t.type !== "despesa";
  const isDespesa = (t: Transaction) => t.type === "despesa";

  const recebido = useMemo(() => monthTx.filter((t) => isReceita(t) && t.status === "Recebido").reduce((a, t) => a + t.value, 0), [monthTx]);
  const pendente = useMemo(() => monthTx.filter((t) => isReceita(t) && t.status === "Pendente").reduce((a, t) => a + t.value, 0), [monthTx]);
  const cancelado = useMemo(() => monthTx.filter((t) => isReceita(t) && t.status === "Cancelado").reduce((a, t) => a + t.value, 0), [monthTx]);
  const reembolsado = useMemo(() => monthTx.filter((t) => isReceita(t) && t.status === "Reembolsado").reduce((a, t) => a + t.value, 0), [monthTx]);
  const despesasPagas = useMemo(() => monthTx.filter((t) => isDespesa(t) && t.status === "Recebido").reduce((a, t) => a + t.value, 0), [monthTx]);
  const despesasPendentes = useMemo(() => monthTx.filter((t) => isDespesa(t) && t.status === "Pendente").reduce((a, t) => a + t.value, 0), [monthTx]);

  const visible = useMemo(
    () => (statusFilter === "Todos" ? transactions : transactions.filter((t) => t.status === statusFilter)),
    [transactions, statusFilter]
  );

  const markReceived = (id: string) => {
    const current = transactions.find((t) => t.id === id);
    const method = current?.method === "-" ? "Pix" : (current?.method ?? "Pix");
    setTransactions((prev) => prev.map((t) => (t.id === id ? { ...t, status: "Recebido", method } : t)));
    markTransactionReceived(id, method).catch(() => {});
  };
  // Máquina de estados mínima (docs/domain-model.md §3): só Pendente→Cancelado
  // e Recebido→Reembolsado. A UI só chama esta função nesses dois casos —
  // nenhuma outra transição tem affordance.
  const updateStatus = (id: string, status: "Cancelado" | "Reembolsado") => {
    setTransactions((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
    updateTransactionStatus(id, status).catch(() => {});
  };
  const remove = (id: string) => {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    // Espelha a cascata que deleteTransaction faz no banco (desvincula
    // sessões antes de ocultar a transação) no estado local otimista.
    setAgendamentos((prev) => prev.map((a) => (a.transactionId === id ? { ...a, transactionId: null } : a)));
    deleteTransaction(id).catch(() => {});
  };
  const linkSession = (sessionId: string, transactionId: string) => {
    // §3: transação em estado terminal não é candidata válida pra novo
    // vínculo — vínculos já existentes não são afetados por essa checagem.
    const tx = transactions.find((t) => t.id === transactionId);
    if (tx && isTransactionTerminal(tx.status)) return;
    setAgendamentos((prev) => prev.map((a) => (a.id === sessionId ? { ...a, transactionId } : a)));
    updateAppointment(sessionId, { transactionId }).catch((err) => console.error("Falha ao vincular sessão:", err));
  };
  const unlinkSession = (sessionId: string) => {
    setAgendamentos((prev) => prev.map((a) => (a.id === sessionId ? { ...a, transactionId: null } : a)));
    updateAppointment(sessionId, { transactionId: null }).catch((err) => console.error("Falha ao desvincular sessão:", err));
  };

  const exportCSV = () => {
    const header = ["Data", "Tipo", "Categoria", "Paciente", "Descrição", "Valor", "Método", "Status"];
    const rows = [...visible].sort((a, b) => b.date.localeCompare(a.date)).map((t) => [
      dateBR(t.date), t.type === "despesa" ? "Despesa" : "Receita", t.category ?? "", t.label, t.note.replace(/\n/g, " "), t.value.toFixed(2).replace(".", ","), t.method, t.status,
    ]);
    const csv = [header, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\r\n");
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `financeiro-${statusFilter.toLowerCase()}-${TODAY_ISO}.csv`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <TopBar subtitle={`Visão geral · ${monthYearLabel(TODAY_ISO)}`} title="Financeiro" right={
        <>
          <GhostButton icon={Download} onClick={exportCSV}>Exportar</GhostButton>
          <GoldButton icon={Plus} onClick={openTransactionModal}>Nova transação</GoldButton>
        </>
      } />

      <div style={{ display: "flex", gap: 8, marginBottom: 18, flexWrap: "wrap" }}>
        {["Todos", ...STATUS_FINANCEIROS].map((p) => (
          <button key={p} onClick={() => setStatusFilter(p)} className="cx-focus cx-btn" style={{ border: `1px solid ${T.hair}`, background: statusFilter === p ? T.ctaBg : "transparent", color: statusFilter === p ? T.ctaText : T.inkSoft, borderRadius: 9, padding: "7px 14px", fontSize: 12.5, fontFamily: "Jost", cursor: "pointer" }}>{p}</button>
        ))}
      </div>

      <div className="cx-grid-fin" style={{ marginBottom: 16 }}>
        <Card>
          <Eyebrow>Meta de {MONTH_PT[new Date(TODAY_ISO + "T00:00:00").getMonth()]}</Eyebrow>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 4 }}>
            <div className="cx-display cx-num" style={{ fontSize: 26, fontWeight: 600 }}>{money(recebido)}</div>
            <div style={{ fontSize: 13, color: T.muted }}>de {money(14300)} projetados</div>
          </div>
          <div style={{ fontSize: 12, color: T.muted, marginBottom: 12 }}>{monthTx.length} lançamentos em {MONTH_PT[new Date(TODAY_ISO + "T00:00:00").getMonth()]}</div>
          <div style={{ height: 8, borderRadius: 6, background: T.hair, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${Math.min(100, (recebido / 14300) * 100)}%`, background: T.gold }} />
          </div>
        </Card>
        <Card style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: T.gold }} />
              <span className="cx-num" style={{ fontSize: 12.5 }}>Recebido — {money(recebido)}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: T.amber }} />
              <span className="cx-num" style={{ fontSize: 12.5 }}>A receber — {money(pendente)}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: T.rust }} />
              <span className="cx-num" style={{ fontSize: 12.5 }}>Cancelado — {money(cancelado)}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: T.muted }} />
              <span className="cx-num" style={{ fontSize: 12.5 }}>Reembolsado — {money(reembolsado)}</span>
            </div>
          </div>
          <Donut recebido={recebido} receber={pendente} />
        </Card>
      </div>

      {(despesasPagas > 0 || despesasPendentes > 0) && (
        <Card style={{ marginBottom: 16, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
          <div>
            <Eyebrow>Despesas do mês</Eyebrow>
            <div className="cx-display cx-num" style={{ fontSize: 18, fontWeight: 600 }}>{money(despesasPagas)} <span style={{ fontSize: 12, color: T.muted, fontWeight: 400 }}>pagas</span></div>
          </div>
          {despesasPendentes > 0 && (
            <div style={{ textAlign: "right" }}>
              <Eyebrow>A pagar</Eyebrow>
              <div className="cx-num" style={{ fontSize: 15, color: T.amber, fontWeight: 500 }}>{money(despesasPendentes)}</div>
            </div>
          )}
        </Card>
      )}

      <Card style={{ padding: 0 }}>
        <div style={{ padding: "16px 20px", borderBottom: `1px solid ${T.hair}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div className="cx-display" style={{ fontSize: 16, fontWeight: 600 }}>Movimentações</div>
            <div style={{ fontSize: 12, color: T.muted }}>{visible.length} lançamentos {statusFilter !== "Todos" ? `· ${statusFilter}` : "no total"}</div>
          </div>
        </div>
        <div className="cx-scroll" style={{ maxHeight: 460, overflowY: "auto" }}>
          {!loaded && <LoadingBlock label="Carregando movimentações..." />}
          {loaded && (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ textAlign: "left", color: T.muted, fontSize: 11.5, textTransform: "uppercase" }}>
                  <th style={{ padding: "10px 20px", fontWeight: 500 }}>Data</th>
                  <th style={{ padding: "10px 8px", fontWeight: 500 }}>Tipo</th>
                  <th style={{ padding: "10px 8px", fontWeight: 500 }}>Descrição</th>
                  <th style={{ padding: "10px 8px", fontWeight: 500 }}>Valor</th>
                  <th style={{ padding: "10px 8px", fontWeight: 500 }}>Método</th>
                  <th style={{ padding: "10px 8px", fontWeight: 500 }}>Status</th>
                  <th style={{ padding: "10px 20px", fontWeight: 500 }}></th>
                </tr>
              </thead>
              <tbody>
                {[...visible].sort((a, b) => b.date.localeCompare(a.date)).map((t) => (
                  <tr key={t.id} className="cx-row-hover" style={{ borderTop: `1px solid ${T.hair}`, cursor: "pointer" }} onClick={() => { setDetailTx(t); setDetailStartAtConfirmarExcluir(false); }}>
                    <td style={{ padding: "11px 20px", color: T.muted, whiteSpace: "nowrap" }}>{dateBR(t.date)}</td>
                    <td style={{ padding: "11px 8px" }}><Badge tone={t.type === "despesa" ? "rust" : "sage"}>{t.type === "despesa" ? "Despesa" : "Receita"}</Badge></td>
                    <td style={{ padding: "11px 8px" }}>
                      <div style={{ fontWeight: 500 }}>{t.label}</div>
                      <div style={{ fontSize: 11.5, color: T.muted }}>{t.category ? `${t.category} · ` : ""}{t.note}</div>
                    </td>
                    <td className="cx-num" style={{ padding: "11px 8px", fontWeight: 500, whiteSpace: "nowrap" }}>{money(t.value)}</td>
                    <td style={{ padding: "11px 8px", color: T.muted, textTransform: "capitalize" }}>{t.method}</td>
                    <td style={{ padding: "11px 8px" }}><Badge tone={financeTone(t.status)}>{t.status}</Badge></td>
                    <td style={{ padding: "11px 20px", whiteSpace: "nowrap" }}>
                      {t.status === "Pendente" && (
                        <button onClick={(e) => { e.stopPropagation(); markReceived(t.id); }} title="Marcar como recebido" className="cx-focus" style={{ background: "none", border: "none", cursor: "pointer", color: T.sage, marginRight: 6 }}><Check size={16} /></button>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (linkedSessionsFor(agendamentos, t.id).length > 0) {
                            setDetailTx(t);
                            setDetailStartAtConfirmarExcluir(true);
                          } else {
                            remove(t.id);
                          }
                        }}
                        title="Excluir"
                        className="cx-focus"
                        style={{ background: "none", border: "none", cursor: "pointer", color: T.muted }}
                      ><Trash2 size={15} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>

      {detailTx && (
        <TransactionDetailModal
          tx={detailTx}
          agendamentos={agendamentos}
          onClose={() => { setDetailTx(null); setDetailStartAtConfirmarExcluir(false); }}
          onLink={(sessionId) => linkSession(sessionId, detailTx.id)}
          onUnlink={unlinkSession}
          onDelete={remove}
          onUpdateStatus={(status) => updateStatus(detailTx.id, status)}
          startAtConfirmarExcluir={detailStartAtConfirmarExcluir}
        />
      )}
    </div>
  );
}

function TransactionModal({ onClose, onSave, patients, agendamentos }: {
  onClose: () => void;
  onSave: (tx: TransactionWritable, linkedSessionIds: string[]) => void;
  patients: Patient[];
  agendamentos: Appointment[];
}) {
  const [type, setType] = useState<TransactionType>("receita");
  const [category, setCategory] = useState(CATEGORIAS_RECEITA[0]);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [patientId, setPatientId] = useState<string | null>(null);
  const [context, setContext] = useState(CONTEXTOS[0]);
  const [note, setNote] = useState("");
  const [value, setValue] = useState("");
  const [status, setStatus] = useState("Pendente");
  const [date, setDate] = useState(TODAY_ISO);
  const [method, setMethod] = useState("Selecione");
  const [packageSize, setPackageSize] = useState("");
  const [linkedSessionIds, setLinkedSessionIds] = useState<string[]>([]);

  const categorias = type === "receita" ? CATEGORIAS_RECEITA : CATEGORIAS_DESPESA;
  const canSave = Number(value) > 0 && !!date;
  const dateLabel = type === "despesa" ? "Data do pagamento *" : "Data do recebimento *";

  const changeType = (t: TransactionType) => { setType(t); setCategory(t === "receita" ? CATEGORIAS_RECEITA[0] : CATEGORIAS_DESPESA[0]); };

  const changeContext = (c: string) => {
    setContext(c);
    setLinkedSessionIds([]);
    if (c !== "Pacote / mensalidade") setPackageSize("");
  };

  const changePatient = (id: string | null) => {
    setPatientId(id);
    setLinkedSessionIds([]);
  };

  // patientId é sempre a identidade real (docs/domain-model.md §9); o nome só
  // é usado abaixo pra texto de exibição (label/nota padrão da transação).
  const selectedPatientName = patients.find((p) => p.id === patientId)?.name ?? "";

  const availableSessions = useMemo(
    () => agendamentos.filter((a) => a.patientId != null && a.patientId === patientId && a.status === "Concluído" && a.transactionId == null),
    [agendamentos, patientId]
  );

  const toggleSession = (id: string) => {
    setLinkedSessionIds((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
  };

  const handleSave = () => {
    if (!canSave) return;
    onSave(
      {
        type,
        category,
        context: type === "receita" ? context : null,
        date,
        label: selectedPatientName.trim() || (type === "receita" ? "Receita avulsa" : "Despesa"),
        note: note.trim() || (selectedPatientName.trim() ? `${category} — ${selectedPatientName.trim()}` : category),
        value: Number(value),
        method: status === "Recebido" ? method : "-",
        status,
        attachments: attachments.map((f) => f.name),
        packageSize: context === "Pacote / mensalidade" && packageSize ? Number(packageSize) : null,
        patientId,
      },
      context === "Sessão avulsa" ? linkedSessionIds : []
    );
    onClose();
  };

  return (
    <Modal title="Nova transação" onClose={onClose} width={520}>
      <div style={{ fontSize: 12.5, color: T.muted, marginBottom: 18 }}>Registre receitas e despesas em uma sequência simples.</div>

      <SectionHeader n={1} title="Natureza e categoria" />
      <div style={{ marginBottom: 14 }}>
        <label style={{ fontSize: 12.5, color: T.inkSoft, display: "block", marginBottom: 6 }}>Tipo da transação *</label>
        <div style={{ display: "flex", gap: 8 }}>
          <TypeCard selected={type === "receita"} onClick={() => changeType("receita")} label="Receita" desc="Dinheiro que entrou ou vai entrar" tone="receita" />
          <TypeCard selected={type === "despesa"} onClick={() => changeType("despesa")} label="Despesa" desc="Dinheiro que saiu ou vai sair" tone="despesa" />
        </div>
      </div>
      <SelectInput label="Categoria *" value={category} onChange={(e) => setCategory(e.target.value)} options={categorias} />

      {type === "receita" && (
        <>
          <SectionHeader n={2} title="Pessoa vinculada e contexto" />
          <SelectInput
            label="Paciente"
            value={patientId ?? ""}
            onChange={(e) => changePatient(e.target.value || null)}
            options={[{ value: "", label: "Selecione um paciente" }, ...patients.map((p) => ({ value: p.id, label: patientOptionLabel(p, patients) }))]}
          />
          <SelectInput label="Contexto do recebimento" value={context} onChange={(e) => changeContext(e.target.value)} options={CONTEXTOS} />

          {context === "Pacote / mensalidade" && (
            <TextInput label="Quantidade de sessões cobertas" type="number" min="1" step="1" placeholder="Ex.: 4" value={packageSize} onChange={(e) => setPackageSize(e.target.value)} />
          )}

          {context === "Sessão avulsa" && patientId && (
            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 12.5, color: T.inkSoft, display: "block", marginBottom: 6 }}>Vincular a uma sessão concluída (opcional)</label>
              {availableSessions.length === 0 ? (
                <div style={{ fontSize: 12, color: T.muted, border: `1px dashed ${T.hair}`, borderRadius: 8, padding: 12 }}>
                  Nenhuma sessão concluída de {selectedPatientName} está disponível pra vincular.
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 6, border: `1px solid ${T.hair}`, borderRadius: 8, padding: 10, maxHeight: 160, overflowY: "auto" }}>
                  {availableSessions.map((s) => (
                    <label key={s.id} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, cursor: "pointer" }}>
                      <input type="checkbox" checked={linkedSessionIds.includes(s.id)} onChange={() => toggleSession(s.id)} />
                      {dateBR(s.date)} · {s.start}
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      <SectionHeader n={type === "receita" ? 3 : 2} title="Valores, datas e observações" />
      <TextInput label="Descrição opcional" placeholder="Ex.: Sessão desta semana" value={note} onChange={(e) => setNote(e.target.value)} />
      <div className="cx-grid-2">
        <TextInput label="Valor (R$) *" type="number" min="0" step="0.01" value={value} onChange={(e) => setValue(e.target.value)} />
        <SelectInput label="Status financeiro *" value={status} onChange={(e) => setStatus(e.target.value)} options={STATUS_FINANCEIROS} />
      </div>
      <div className="cx-grid-2">
        <TextInput label={dateLabel} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <SelectInput label="Método" value={method} onChange={(e) => setMethod(e.target.value)} options={METODOS} />
      </div>
      <AttachmentsBox files={attachments} onAdd={(f) => setAttachments((prev) => [...prev, ...f])} onRemove={(i) => setAttachments((prev) => prev.filter((_, idx) => idx !== i))} />

      <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
        <GoldButton icon={Receipt} disabled={!canSave} onClick={handleSave}>Registrar</GoldButton>
        <GhostButton onClick={onClose}>Cancelar</GhostButton>
      </div>
    </Modal>
  );
}

function TransactionDetailModal({ tx, agendamentos, onClose, onLink, onUnlink, onDelete, onUpdateStatus, startAtConfirmarExcluir = false }: {
  tx: Transaction;
  agendamentos: Appointment[];
  onClose: () => void;
  onLink: (sessionId: string) => void;
  onUnlink: (sessionId: string) => void;
  onDelete: (id: string) => void;
  onUpdateStatus: (status: "Cancelado" | "Reembolsado") => void;
  startAtConfirmarExcluir?: boolean;
}) {
  const [screen, setScreen] = useState<"detalhe" | "confirmarExcluir" | "confirmarVincular" | "confirmarCancelar" | "confirmarReembolsar">(startAtConfirmarExcluir ? "confirmarExcluir" : "detalhe");
  const [pendingLinkSessionId, setPendingLinkSessionId] = useState<string | null>(null);
  const linkedSessions = linkedSessionsFor(agendamentos, tx.id);
  const availableSessions = tx.patientId
    ? agendamentos.filter((a) => a.patientId === tx.patientId && a.status === "Concluído" && a.transactionId == null)
    : [];
  // Só sessões ainda Concluídas consomem vaga do pacote (docs/domain-model.md §5,
  // "PacoteConsumido"/"PacoteRestaurado") — uma sessão vinculada que depois foi
  // reagendada ou cancelada continua na lista (pra não sumir sem explicação),
  // mas não deve contar pro cálculo de consumo.
  const consumido = linkedSessions.filter((a) => a.status === "Concluído").length;
  const restante = tx.packageSize != null ? Math.max(0, tx.packageSize - consumido) : null;
  const esgotado = tx.packageSize != null && consumido >= tx.packageSize;
  const sessionWord = linkedSessions.length === 1 ? "sessão" : "sessões";

  // A pergunta é sempre "vincular ESTA sessão ultrapassaria a capacidade?",
  // não "o pacote já está esgotado?" — hoje os dois resultados coincidem
  // porque toda sessão em `availableSessions` já é Concluída (logo, vinculá-la
  // sempre soma 1 a `consumido`), mas a regra é expressa por sessão pra
  // continuar correta se essa premissa mudar no futuro.
  const linkingWouldExceedCapacity = (session: Appointment) => {
    if (tx.packageSize == null) return false;
    const consumidoAposVincular = session.status === "Concluído" ? consumido + 1 : consumido;
    return consumidoAposVincular > tx.packageSize;
  };

  return (
    <Modal title="Detalhes do recebimento" onClose={onClose} width={520}>
      {screen === "detalhe" && (
        <>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
            <div>
              <div className="cx-display" style={{ fontSize: 18, fontWeight: 600 }}>{tx.label}</div>
              <div style={{ fontSize: 12, color: T.muted }}>{dateBR(tx.date)} · {tx.method}</div>
            </div>
            <Badge tone={financeTone(tx.status)}>{tx.status}</Badge>
          </div>
          <div className="cx-num" style={{ fontSize: 24, fontWeight: 600, marginBottom: 18 }}>{money(tx.value)}</div>

          {tx.packageSize != null && (
            <div style={{ marginBottom: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: T.muted, marginBottom: 6 }}>
                <span>{consumido} de {tx.packageSize} sessões usadas</span>
                <span>{esgotado ? "Pacote esgotado" : `${restante} restante${restante === 1 ? "" : "s"}`}</span>
              </div>
              <div style={{ height: 8, borderRadius: 6, background: T.hair, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${Math.min(100, (consumido / tx.packageSize) * 100)}%`, background: esgotado ? T.rust : T.gold }} />
              </div>
            </div>
          )}

          <div style={{ marginBottom: 16 }}>
            <Eyebrow>Sessões vinculadas a este recebimento</Eyebrow>
            {linkedSessions.length === 0 ? (
              <div style={{ fontSize: 12, color: T.muted, marginTop: 2 }}>Nenhuma sessão vinculada ainda.</div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 8 }}>
                {linkedSessions.map((s) => (
                  <div key={s.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", border: `1px solid ${T.hair}`, borderRadius: 8, padding: "8px 12px", fontSize: 12.5 }}>
                    <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <CheckCircle2 size={14} color={s.status === "Concluído" ? T.sage : T.muted} />
                      {dateBR(s.date)} · {s.start}
                      {s.status !== "Concluído" && <Badge tone={agendaStatusTone(s.status)}>{s.status} — não consome vaga</Badge>}
                    </span>
                    <button onClick={() => onUnlink(s.id)} className="cx-focus" style={{ display: "flex", alignItems: "center", gap: 5, background: "none", border: "none", cursor: "pointer", color: T.rust, fontSize: 12 }}>Desvincular</button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {tx.patientId && !isTransactionTerminal(tx.status) && (
            <div style={{ marginBottom: 20 }}>
              <Eyebrow>Sessões disponíveis para vincular</Eyebrow>
              {availableSessions.length === 0 ? (
                <div style={{ fontSize: 12, color: T.muted, marginTop: 2 }}>Nenhuma sessão concluída sem vínculo no momento.</div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 8 }}>
                  {availableSessions.map((s) => (
                    <div key={s.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", border: `1px solid ${T.hair}`, borderRadius: 8, padding: "8px 12px", fontSize: 12.5 }}>
                      <span>{dateBR(s.date)} · {s.start}</span>
                      <button
                        onClick={() => {
                          if (linkingWouldExceedCapacity(s)) {
                            setPendingLinkSessionId(s.id);
                            setScreen("confirmarVincular");
                          } else {
                            onLink(s.id);
                          }
                        }}
                        className="cx-focus"
                        style={{ display: "flex", alignItems: "center", gap: 5, background: "none", border: "none", cursor: "pointer", color: T.goldDeep, fontSize: 12 }}
                      ><Repeat size={12} />Vincular</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {tx.status === "Pendente" && (
              <GhostButton
                onClick={() => {
                  if (linkedSessions.some((a) => a.status === "Concluído")) {
                    setScreen("confirmarCancelar");
                  } else {
                    onUpdateStatus("Cancelado");
                    onClose();
                  }
                }}
              >
                Cancelar cobrança
              </GhostButton>
            )}
            {tx.status === "Recebido" && (
              <GhostButton
                onClick={() => {
                  if (linkedSessions.some((a) => a.status === "Concluído")) {
                    setScreen("confirmarReembolsar");
                  } else {
                    onUpdateStatus("Reembolsado");
                    onClose();
                  }
                }}
              >
                Marcar como reembolsado
              </GhostButton>
            )}
            <GhostButton icon={Trash2} onClick={() => { if (linkedSessions.length > 0) { setScreen("confirmarExcluir"); } else { onDelete(tx.id); onClose(); } }}>Excluir</GhostButton>
            <GhostButton onClick={onClose}>Fechar</GhostButton>
          </div>
        </>
      )}

      {screen === "confirmarExcluir" && (
        <ConfirmScreen icon={Trash2} confirmLabel="Excluir mesmo assim" onConfirm={() => { onDelete(tx.id); onClose(); }} onCancel={() => setScreen("detalhe")}>
          Esta transação possui {linkedSessions.length} {sessionWord} vinculada{linkedSessions.length === 1 ? "" : "s"}.
          {" "}Excluir vai desvincular {linkedSessions.length === 1 ? "essa sessão" : "essas sessões"} automaticamente
          {tx.packageSize != null ? " e remover o registro do pacote." : "."}
        </ConfirmScreen>
      )}

      {screen === "confirmarVincular" && (
        <ConfirmScreen
          icon={Repeat}
          confirmLabel="Vincular mesmo assim"
          onConfirm={() => {
            if (pendingLinkSessionId) onLink(pendingLinkSessionId);
            setPendingLinkSessionId(null);
            setScreen("detalhe");
          }}
          onCancel={() => { setPendingLinkSessionId(null); setScreen("detalhe"); }}
        >
          Vincular esta sessão vai ultrapassar a capacidade deste pacote ({tx.packageSize} sessões). Você pode vincular mesmo assim, se for uma exceção combinada com a paciente.
        </ConfirmScreen>
      )}

      {screen === "confirmarCancelar" && (
        <ConfirmScreen confirmLabel="Cancelar mesmo assim" cancelLabel="Voltar" onConfirm={() => { onUpdateStatus("Cancelado"); onClose(); }} onCancel={() => setScreen("detalhe")}>
          Esta transação possui {consumido} sessão{consumido === 1 ? "" : "ões"} concluída{consumido === 1 ? "" : "s"} vinculada{consumido === 1 ? "" : "s"}.
          {" "}Cancelar não desfaz esse vínculo automaticamente — as sessões continuam válidas e o consumo do pacote (se houver) permanece exatamente como está.
        </ConfirmScreen>
      )}

      {screen === "confirmarReembolsar" && (
        <ConfirmScreen confirmLabel="Marcar como reembolsado mesmo assim" cancelLabel="Voltar" onConfirm={() => { onUpdateStatus("Reembolsado"); onClose(); }} onCancel={() => setScreen("detalhe")}>
          Esta transação possui {consumido} sessão{consumido === 1 ? "" : "ões"} concluída{consumido === 1 ? "" : "s"} vinculada{consumido === 1 ? "" : "s"}.
          {" "}Marcar como reembolsado não desfaz esse vínculo automaticamente — as sessões continuam válidas e o consumo do pacote (se houver) permanece exatamente como está.
        </ConfirmScreen>
      )}
    </Modal>
  );
}

/* ----------------------------- Produtividade (kanban c/ drag-and-drop) ----------------------------- */
function Produtividade({ kanban, setKanban, loaded }: {
  kanban: KanbanBoard; setKanban: React.Dispatch<React.SetStateAction<KanbanBoard>>; loaded: boolean;
}) {
  const [dragCard, setDragCard] = useState<{ id: string; from: string } | null>(null);
  const [overCol, setOverCol] = useState<string | null>(null);
  const [addingIn, setAddingIn] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const onDrop = (col: string) => {
    if (!dragCard) return;
    if (dragCard.from === col) { setDragCard(null); setOverCol(null); return; }
    const position = kanban[col]?.length ?? 0;
    setKanban((prev) => {
      const card = prev[dragCard.from].find((c) => c.id === dragCard.id);
      if (!card) return prev;
      const next = { ...prev };
      next[dragCard.from] = next[dragCard.from].filter((c) => c.id !== dragCard.id);
      next[col] = [...next[col], card];
      return next;
    });
    moveKanbanCard(dragCard.id, col, position).catch(() => {});
    setDragCard(null); setOverCol(null);
  };

  const addCard = async (col: string) => {
    if (!draft.trim()) { setAddingIn(null); return; }
    const text = draft.trim();
    setDraft(""); setAddingIn(null);
    try {
      const card = await insertKanbanCard(col, text, kanban[col]?.length ?? 0);
      setKanban((prev) => ({ ...prev, [col]: [...prev[col], card] }));
    } catch {
      // falha silenciosa: mantém o quadro como estava antes da tentativa
    }
  };

  const removeCard = (col: string, id: string) => {
    setKanban((prev) => ({ ...prev, [col]: prev[col].filter((c) => c.id !== id) }));
    deleteKanbanCard(id).catch(() => {});
  };

  return (
    <div>
      <TopBar subtitle="Kanban do consultório" title="Produtividade" right={<GhostButton icon={LayoutList}>Ver como lista</GhostButton>} />
      {!loaded ? <LoadingBlock label="Carregando quadro..." /> : (
        <div className="cx-grid-3">
          {KANBAN_COLUMNS.map((col) => {
            const cards = kanban[col] ?? [];
            return (
              <Card key={col} className={overCol === col ? "cx-drop-over" : ""} onDragOver={(e) => { e.preventDefault(); setOverCol(col); }} onDragLeave={() => setOverCol((c) => (c === col ? null : c))} onDrop={() => onDrop(col)} style={{ background: T.cream, border: `1px solid ${T.hair}` }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                  <div style={{ fontWeight: 500, fontSize: 13.5 }}>{col}</div>
                  <Badge>{cards.length}</Badge>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8, minHeight: 60 }}>
                  {cards.length === 0 && !addingIn && <div style={{ fontSize: 12, color: T.muted, border: `1px dashed ${T.hair}`, borderRadius: 8, padding: 16, textAlign: "center" }}>Solte cartões aqui</div>}
                  {cards.map((c) => (
                    <div key={c.id} draggable onDragStart={() => setDragCard({ id: c.id, from: col })} onDragEnd={() => { setDragCard(null); setOverCol(null); }} style={{ background: T.card, border: `1px solid ${T.hair}`, borderRadius: 9, padding: "10px 12px", fontSize: 12.8, display: "flex", alignItems: "center", gap: 8, cursor: "grab" }}>
                      <GripVertical size={13} color={T.muted} />
                      <span style={{ flex: 1 }}>{c.text}</span>
                      <button onClick={() => removeCard(col, c.id)} className="cx-focus" style={{ background: "none", border: "none", cursor: "pointer", color: T.muted }}><X size={13} /></button>
                    </div>
                  ))}
                  {addingIn === col && (
                    <input autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void addCard(col); if (e.key === "Escape") setAddingIn(null); }} onBlur={() => void addCard(col)} placeholder="Descrever tarefa..." className="cx-focus" style={{ border: `1px solid ${T.gold}`, borderRadius: 8, padding: "9px 11px", fontFamily: "Jost", fontSize: 12.8, background: T.card }} />
                  )}
                </div>
                <GhostButton icon={Plus} style={{ marginTop: 10, width: "100%", justifyContent: "center" }} onClick={() => { setAddingIn(col); setDraft(""); }}>Adicionar cartão</GhostButton>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ----------------------------- Documentos ----------------------------- */
function Documentos() {
  const cats = [
    { icon: FileSignature, title: "Contratos", desc: "Psicoterapia e avaliação psicológica", n: 2 },
    { icon: ScrollText, title: "Declarações", desc: "Acompanhamento, comparecimento e recebimento", n: 3 },
    { icon: Stamp, title: "Atestados", desc: "Afastamento, aptidão e psicológico", n: 4 },
  ];
  return (
    <div>
      <TopBar subtitle="Gere documentos, templates e assinaturas" title="Documentos & templates" right={<><GhostButton icon={Upload}>Importar para assinar</GhostButton><GoldButton icon={Plus}>Gerar documento</GoldButton></>} />
      <div className="cx-grid-3">
        {cats.map((c) => (
          <Card key={c.title} hoverable>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: T.goldTint, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 14 }}><c.icon size={19} color={T.goldDeep} /></div>
            <div className="cx-display" style={{ fontSize: 16, fontWeight: 600, marginBottom: 4 }}>{c.title}</div>
            <div style={{ fontSize: 12.5, color: T.muted, marginBottom: 10 }}>{c.desc}</div>
            <Badge>{c.n} modelos</Badge>
          </Card>
        ))}
      </div>
    </div>
  );
}

/* ----------------------------- Supervisão ----------------------------- */
function Supervisao() {
  const [tab, setTab] = useState("Supervisionando");
  return (
    <div>
      <TopBar subtitle="Sua área de supervisão" title="Supervisão" right={<GhostButton icon={Download}>Relatório</GhostButton>} />
      <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
        {["Supervisor", "Supervisionando", "Grupos"].map((t) => (
          <button key={t} onClick={() => setTab(t)} className="cx-focus cx-btn" style={{ border: `1px solid ${T.hair}`, background: tab === t ? T.ctaBg : "transparent", color: tab === t ? T.ctaText : T.inkSoft, borderRadius: 9, padding: "8px 15px", fontSize: 13, fontFamily: "Jost", cursor: "pointer" }}>{t}</button>
        ))}
      </div>
      <Card style={{ textAlign: "center", padding: "48px 20px" }}>
        <div style={{ width: 46, height: 46, borderRadius: "50%", background: T.goldTint, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}><GraduationCap size={21} color={T.goldDeep} /></div>
        <div style={{ fontSize: 14, marginBottom: 16, color: T.inkSoft }}>Você ainda não cadastrou supervisionandos.</div>
        <GoldButton icon={Plus} style={{ margin: "0 auto" }}>Cadastrar primeiro</GoldButton>
      </Card>
    </div>
  );
}

/* ----------------------------- Dúvidas ----------------------------- */
function Duvidas() {
  const topics = [
    { title: "Primeiros passos", desc: "Comece a usar o sistema", n: 1 },
    { title: "Pacientes", desc: "Cadastro e gerenciamento de pacientes", n: 3 },
    { title: "Agenda", desc: "Agendamentos e consultas", n: 3 },
    { title: "Prontuário", desc: "Notas clínicas e evolução", n: 3 },
    { title: "Financeiro", desc: "Controle financeiro e pagamentos", n: 6 },
    { title: "Teleconsulta", desc: "Consultas online e Google Meet", n: 3 },
    { title: "Geral", desc: "Dúvidas gerais sobre o sistema", n: 10 },
    { title: "Supervisão", desc: "Supervisionandos, casos e encontros", n: 1 },
    { title: "Equipe", desc: "Convide assistentes com acesso controlado", n: 1 },
    { title: "Documentos", desc: "Gere documentos, crie modelos e colete assinaturas", n: 2 },
  ];
  return (
    <div>
      <TopBar subtitle="Central de ajuda" title="Como podemos ajudar?" />
      <div style={{ position: "relative", marginBottom: 22 }}>
        <Search size={16} color={T.muted} style={{ position: "absolute", left: 16, top: 14 }} />
        <input placeholder="Buscar um artigo..." className="cx-focus" style={{ width: "100%", padding: "13px 16px 13px 42px", borderRadius: 10, border: `1px solid ${T.hair}`, fontFamily: "Jost", fontSize: 14, background: T.card }} />
      </div>
      <div className="cx-grid-3" style={{ gap: 14 }}>
        {topics.map((t) => (
          <Card key={t.title} hoverable>
            <div className="cx-display" style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}>{t.title}</div>
            <div style={{ fontSize: 12.5, color: T.muted, marginBottom: 10 }}>{t.desc}</div>
            <Badge>{t.n} artigo{t.n > 1 ? "s" : ""}</Badge>
          </Card>
        ))}
      </div>
    </div>
  );
}

/* ----------------------------- Configurações ----------------------------- */
function Field({ label, value, hint, ...props }: { label: string; value?: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={{ fontSize: 12.5, color: T.inkSoft, display: "block", marginBottom: 6 }}>{label}</label>
      <input defaultValue={value} className="cx-focus" style={{ width: "100%", padding: "10px 13px", borderRadius: 8, border: `1px solid ${T.hair}`, fontFamily: "Jost", fontSize: 13.5, background: T.cream }} {...props} />
      {hint && <div style={{ fontSize: 11.5, color: T.muted, marginTop: 5 }}>{hint}</div>}
    </div>
  );
}

function Configuracoes({ patients, transactions, agendamentos, kanban }: {
  patients: Patient[]; transactions: Transaction[]; agendamentos: Appointment[]; kanban: KanbanBoard;
}) {
  const [section, setSection] = useState("perfil");
  const [saved, setSaved] = useState(false);

  const downloadBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: "ARM Psicologia",
      patients, transactions, agendamentos, kanban,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `arm-backup-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const sections = [
    { key: "perfil", label: "Perfil profissional" },
    { key: "conta", label: "Conta e privacidade" },
    { key: "google", label: "Conexão com o Google Meet" },
    { key: "nfse", label: "Nota fiscal e Receita Saúde" },
    { key: "equipe", label: "Equipe" },
  ];
  return (
    <div>
      <TopBar subtitle="Sua conta" title="Configurações" />
      <div className="cx-config-grid">
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {sections.map((s) => (
            <button key={s.key} onClick={() => setSection(s.key)} className="cx-focus" style={{ textAlign: "left", padding: "10px 12px", borderRadius: 8, border: "none", cursor: "pointer", background: section === s.key ? T.goldTint : "transparent", color: section === s.key ? T.goldDeep : T.inkSoft, fontFamily: "Jost", fontSize: 13.3 }}>{s.label}</button>
          ))}
        </div>
        <div>
          {section === "perfil" && (
            <Card>
              <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 22 }}>
                <Avatar name="Alexandra Rocha" size={58} />
                <div><GhostButton>Alterar foto</GhostButton><div style={{ fontSize: 11, color: T.muted, marginTop: 6 }}>JPG, PNG ou WEBP, até 5MB.</div></div>
              </div>
              <div className="cx-grid-2" style={{ gap: 16 }}>
                <Field label="Nome completo" value="Alexandra Rocha Monteiro" />
                <Field label="CRP" value="10/09623 AP" />
                <Field label="CPF" value="•••.•••.•••-••" hint="Usado em contratos, recibos e notas fiscais." />
                <Field label="Telefone" value="(96) 99164-9044" />
              </div>
              <Field label="Abordagem clínica principal" value="Terapia Cognitivo-Comportamental (TCC)" hint="Personaliza os resumos e evoluções gerados. Pode ser ajustada por paciente." />
              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 12.5, color: T.inkSoft, display: "block", marginBottom: 8 }}>Abordagens clínicas adicionais</label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {["TCC · Principal", "Psicanálise", "ACT", "DBT", "Gestalt", "Sistêmica", "Neuropsicológica", "Contextuais"].map((a) => (
                    <Badge key={a} tone={a.includes("Principal") ? "gold" : "muted"}>{a}</Badge>
                  ))}
                </div>
              </div>
              <div style={{ height: 1, background: T.hair, margin: "20px 0" }} />
              <div className="cx-display" style={{ fontSize: 16, fontWeight: 600, marginBottom: 14 }}>Identidade visual</div>
              <div className="cx-grid-2" style={{ gap: 16 }}>
                <Field label="Nome do consultório" value="ARM Psicologia" />
                <Field label="E-mail profissional" value="psialexandrarocha@gmail.com" />
                <Field label="Endereço" value="Macapá / AP — atendimentos também online" />
                <Field label="Cor principal dos documentos" value="#AD8A4E" />
              </div>
              <div style={{ padding: 16, borderRadius: 10, border: `1px solid ${T.hair}`, background: T.cream, marginBottom: 16 }}>
                <Eyebrow>Pré-visualização do cabeçalho</Eyebrow>
                <div className="cx-display" style={{ fontSize: 15, fontWeight: 600 }}>Alexandra Rocha Monteiro</div>
                <div style={{ fontSize: 12, color: T.muted }}>CRP: 10/09623 AP · psialexandrarocha@gmail.com · Macapá/AP</div>
              </div>
              <GoldButton onClick={() => { setSaved(true); setTimeout(() => setSaved(false), 2000); }}>{saved ? "Salvo!" : "Salvar perfil profissional"}</GoldButton>
            </Card>
          )}
          {section === "nfse" && (
            <Card>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
                <div className="cx-display" style={{ fontSize: 17, fontWeight: 600 }}>Nota fiscal e Receita Saúde</div>
                <Badge tone="sage">Habilitada</Badge>
              </div>
              <div style={{ padding: 14, borderRadius: 10, background: T.amberTint, marginBottom: 20, fontSize: 12.5, color: T.inkSoft, display: "flex", gap: 8 }}>
                <span>⚠️</span><span>Macapá ainda não emite no padrão Nacional de NFS-e. A emissão continua sendo feita pelo sistema da prefeitura até a migração da cidade.</span>
              </div>
              <div className="cx-grid-2" style={{ gap: 16 }}>
                <Field label="CNPJ" value="—" />
                <Field label="Inscrição municipal" value="—" />
                <Field label="Município" value="Macapá — AP" />
                <Field label="Regime de tributação" value="Simples Nacional" />
                <Field label="Código do serviço" value="Psicologia · 041601" />
                <Field label="Alíquota efetiva do DAS (%)" value="" hint="Confirme com sua contadora antes de preencher." />
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, marginBottom: 16 }}>
                <input type="checkbox" defaultChecked className="cx-focus" />
                Quando o paciente tiver responsável, emitir a nota no nome do responsável
              </div>
              <GoldButton>Salvar dados da empresa</GoldButton>
            </Card>
          )}
          {section === "conta" && (
            <Card>
              <div className="cx-display" style={{ fontSize: 17, fontWeight: 600, marginBottom: 6 }}>Backup dos seus dados</div>
              <div style={{ fontSize: 12.5, color: T.inkSoft, marginBottom: 18, lineHeight: 1.6 }}>
                Os dados já ficam salvos no Supabase. Este backup é só um extra: um arquivo local
                para consultar ou migrar offline se precisar.
              </div>
              <div style={{ padding: 14, borderRadius: 10, background: T.cream, display: "flex", gap: 10, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>Baixar backup completo</div>
                  <div style={{ fontSize: 11.5, color: T.muted }}>{patients.length} pacientes · {transactions.length} transações · {agendamentos.length} agendamentos</div>
                </div>
                <GoldButton icon={Download} onClick={downloadBackup}>Baixar backup (.json)</GoldButton>
              </div>
            </Card>
          )}
          {(section === "google" || section === "equipe") && (
            <Card style={{ textAlign: "center", padding: "48px 20px" }}>
              <div style={{ fontSize: 14, color: T.inkSoft }}>{section === "equipe" ? "Nenhum membro ainda. Convide seu(sua) primeiro(a) assistente." : "Configurações desta seção em breve."}</div>
              {section === "equipe" && <GoldButton icon={Plus} style={{ margin: "16px auto 0" }}>Convidar membro</GoldButton>}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

/* ----------------------------- App shell ----------------------------- */
export default function ClinicaApp() {
  const [active, setActive] = useState("inicio");
  const [modal, setModal] = useState<"patient" | "transaction" | "appointment" | null>(null);
  const [theme, setTheme] = useState("light");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    applyTheme(next);
    setTheme(next);
  };

  const goTo = (key: string) => { setActive(key); setMobileNavOpen(false); };

  const [openPatientId, setOpenPatientId] = useState<string | null>(null);
  const goToPatient = (patientId: string | null) => { setOpenPatientId(patientId); setActive("pacientes"); setMobileNavOpen(false); };

  const [role, setRole] = useState<ProfileRole | null>(null);
  const patientSource: PatientSource = patientSourceForRole(role);

  const [patients, setPatients] = useState<Patient[]>([]);
  const [patientsLoaded, setPatientsLoaded] = useState(false);
  const [guardians, setGuardians] = useState<Guardian[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [txLoaded, setTxLoaded] = useState(false);
  const [agendamentos, setAgendamentos] = useState<Appointment[]>([]);
  const [agLoaded, setAgLoaded] = useState(false);
  const [kanban, setKanban] = useState<KanbanBoard>({});
  const [kanbanLoaded, setKanbanLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    // O papel (psicologa/assistente) decide se pacientes é buscado via a
    // tabela "patients" (com notes) ou a view "patients_admin" (sem notes) —
    // por isso o perfil é resolvido antes de buscar os pacientes.
    fetchCurrentProfile()
      .then((profile) => {
        if (cancelled) return;
        const resolvedRole = profile?.role ?? null;
        setRole(resolvedRole);
        const source = patientSourceForRole(resolvedRole);
        return fetchPatients(source).then((rows) => {
          if (!cancelled) { setPatients(rows); setPatientsLoaded(true); }
        });
      })
      .catch(() => setPatientsLoaded(true));
    fetchGuardians().then((rows) => { if (!cancelled) setGuardians(rows); }).catch(() => {});
    fetchTransactions().then((rows) => { if (!cancelled) { setTransactions(rows); setTxLoaded(true); } }).catch(() => setTxLoaded(true));
    fetchAppointments().then((rows) => { if (!cancelled) { setAgendamentos(rows); setAgLoaded(true); } }).catch(() => setAgLoaded(true));
    fetchKanban().then((board) => { if (!cancelled) { setKanban(board); setKanbanLoaded(true); } }).catch(() => setKanbanLoaded(true));
    return () => { cancelled = true; };
  }, []);

  const addPatient = async (input: PatientWritable) => {
    try {
      const patient = await insertPatient(patientSource, input);
      setPatients((prev) => [patient, ...prev]);
    } catch {
      // falha silenciosa: nada é adicionado localmente se a escrita falhar
    }
  };

  const addAppointments = async (occurrences: NewEventOccurrence[]) => {
    const results = await Promise.allSettled(occurrences.map((o) => insertAppointment({ ...o, status: "Agendado" })));
    const created = results
      .filter((r): r is PromiseFulfilledResult<Appointment> => r.status === "fulfilled")
      .map((r) => r.value);
    if (created.length > 0) setAgendamentos((prev) => [...prev, ...created]);
  };

  const addTransaction = async (tx: TransactionWritable, linkedSessionIds: string[] = []) => {
    try {
      const inserted = await insertTransaction(tx);
      setTransactions((prev) => [inserted, ...prev]);
      if (linkedSessionIds.length > 0) {
        setAgendamentos((prev) => prev.map((a) => (linkedSessionIds.includes(a.id) ? { ...a, transactionId: inserted.id } : a)));
        updateAppointmentsByIds(linkedSessionIds, { transactionId: inserted.id }).catch(() => {});
      }
    } catch {
      // falha silenciosa: nada é adicionado localmente se a escrita falhar
    }
  };

  const screens: Record<string, React.ReactNode> = {
    inicio: <Inicio onNav={goTo} openPatientModal={() => setModal("patient")} openTransactionModal={() => setModal("transaction")} openAppointmentModal={() => setModal("appointment")} financeiro={transactions} agendamentos={agendamentos} patients={patients} />,
    agenda: <Agenda agendamentos={agendamentos} setAgendamentos={setAgendamentos} loaded={agLoaded} patients={patients} setTransactions={setTransactions} onNavigateToPatient={goToPatient} openAppointmentModal={() => setModal("appointment")} />,
    pacientes: <Pacientes patients={patients} setPatients={setPatients} loaded={patientsLoaded} openPatientModal={() => setModal("patient")} responsaveis={guardians} agendamentos={agendamentos} source={patientSource} role={role} openPatientId={openPatientId} onConsumeOpenPatientId={() => setOpenPatientId(null)} />,
    financeiro: <Financeiro transactions={transactions} setTransactions={setTransactions} loaded={txLoaded} openTransactionModal={() => setModal("transaction")} agendamentos={agendamentos} setAgendamentos={setAgendamentos} />,
    produtividade: <Produtividade kanban={kanban} setKanban={setKanban} loaded={kanbanLoaded} />,
    documentos: <Documentos />,
    supervisao: <Supervisao />,
    duvidas: <Duvidas />,
    config: <Configuracoes patients={patients} transactions={transactions} agendamentos={agendamentos} kanban={kanban} />,
  };

  return (
    <div className="cx-app" style={{ display: "flex", height: "100vh", background: T.cream, position: "relative" }}>
      <Fonts />
      <MobileTopBar onOpenMenu={() => setMobileNavOpen(true)} />
      <Sidebar active={active} onChange={goTo} mobileOpen={mobileNavOpen} onClose={() => setMobileNavOpen(false)} theme={theme} onToggleTheme={toggleTheme} />
      <div className="cx-scroll cx-main-content" style={{ flex: 1, overflowY: "auto", padding: "28px 34px" }}>
        {screens[active]}
      </div>
      {modal === "patient" && <PatientFormModal onClose={() => setModal(null)} onSave={(input) => { void addPatient(input); setModal(null); }} canEditNotes={role === "psicologa"} />}
      {modal === "transaction" && <TransactionModal onClose={() => setModal(null)} onSave={(tx, linkedSessionIds) => void addTransaction(tx, linkedSessionIds)} patients={patients} agendamentos={agendamentos} />}
      {modal === "appointment" && <NewEventModal patients={patients} onClose={() => setModal(null)} onSave={(occurrences) => void addAppointments(occurrences)} />}
    </div>
  );
}
