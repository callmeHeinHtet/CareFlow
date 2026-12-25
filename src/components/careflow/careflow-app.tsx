"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { X } from "lucide-react";
import { orderQueue } from "../../lib/visit-list";
import type { DemoState, Patient, PatientRow, Prescription, Priority, Role } from "../../lib/types";
import { AppShell } from "./app-shell";
import { navItems, type ViewId } from "./constants";
import { OverviewView } from "./overview-view";
import { PatientEditDialog, PatientRegistrationDialog } from "./patient-dialogs";
import { loadRecord } from "./patient-search";
import { PatientDrawer } from "./patient-drawer";
import { PatientsView } from "./patients-view";
import { ReferenceSectionView } from "./support-views";
import { ConsultationDialog, TriageDialog } from "./workflow-dialogs";
import { AuditView, BillingView, ConsultationView, PharmacyView, QueueView, TriageView } from "./workspace-views";

type MutationMethod = "POST" | "PATCH";

function currentWorkspace() {
  return navItems.find(item => item.id === window.location.hash.slice(1))?.id ?? "overview";
}

function watchWorkspace(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

export function CareFlowApp({ role, displayName, initialData }: { role: Role; displayName: string; initialData: DemoState }) {
  const [data, setData] = useState(initialData);
  const view = useSyncExternalStore<ViewId>(watchWorkspace, currentWorkspace, () => "overview");
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<Patient | null>(null);
  const [direct, setDirect] = useState(false);
  const [target, setTarget] = useState<Patient | null>(null);
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), [view, query]);
  const [notice, setNotice] = useState("");
  const [formError, setFormError] = useState("");
  const noticeTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(noticeTimer.current), []);
  const [busy, setBusy] = useState(false);
  const setView = (next: ViewId, keepSearch = false) => {
    setTarget(null);
    if (!keepSearch) setQuery("");
    if (view !== next) window.location.hash = next;
    window.scrollTo(0, 0);
  };
  const [triageOpen, setTriageOpen] = useState(false);
  const [consultOpen, setConsultOpen] = useState(false);
  const [registrationOpen, setRegistrationOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  // An older search result can be outside the recent dashboard snapshot.
  const worklist = target && target.stage === view ? {
    ...data, patients: [target, ...data.patients.filter(patient => patient.visitId !== target.visitId)],
  } : data;
  useEffect(() => {
    if (target?.stage !== view) return;
    const row = document.getElementById(`${view}-${target.visitId}`);
    row?.scrollIntoView({ block: "center" });
    row?.querySelector("button")?.focus({ preventScroll: true });
  }, [target, view]);
  const queue = useMemo(() => orderQueue(data.patients.filter(patient => ["waiting", "triage"].includes(patient.stage))), [data.patients]);
  const can = (roles: Role[]) => roles.includes(role) || role === "Admin";
  const total = (patient: Patient) => patient.billing.consultation + patient.billing.labs + patient.billing.medication;
  const dateLabel = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", weekday: "short", timeZone: "UTC" }).format(new Date(data.generatedAt));

  const refresh = async () => {
    const response = await fetch("/api/workspace", { cache: "no-store" });
    if (!response.ok) throw new Error("Could not refresh the workspace");
    setData((await response.json()).data as DemoState);
  };

  const closeForm = () => {
    setFormError("");
    setTriageOpen(false);
    setConsultOpen(false);
    setRegistrationOpen(false);
    setEditOpen(false);
  };

  const closeWorkflows = () => {
    closeForm();
    setActive(null);
    setDirect(false);
  };

  const mutate = async (method: MutationMethod, path: string, body: unknown, message: string) => {
    if (busy) return;
    window.clearTimeout(noticeTimer.current);
    setNotice("");
    setFormError("");
    setBusy(true);
    try {
      const response = await fetch(path, {
        method,
        headers: { "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify(body),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error?.message ?? "The action could not be completed");
      await refresh();
      setTarget(null);
      closeWorkflows();
      setNotice(message);
      noticeTimer.current = window.setTimeout(() => setNotice(""), 4000);
    } catch (error) {
      const reason = (error as Error).message;
      if (registrationOpen || editOpen || triageOpen || consultOpen) setFormError(reason);
      else setNotice(reason);
    } finally {
      setBusy(false);
    }
  };

  function open(patient: Patient) {
    pending.current?.abort();
    setDirect(false);
    setActive(patient);
  }

  function actionLabel(patient: PatientRow) {
    if (patient.stage === "triage" || patient.stage === "waiting") {
      if (can(["Nurse"])) return "Triage";
    }
    if (patient.stage === "consultation" && can(["Doctor"])) return "Consult";
    if (patient.stage === "pharmacy" && can(["Pharmacy"])) return "Pharmacy";
    if (patient.stage === "billing" && can(["Cashier"])) return "Billing";
    if (can(["Reception", "Nurse"])) return "Edit";
  }

  function goToVisit(patient: Patient) {
    if (patient.stage !== "billing" && patient.stage !== "pharmacy") return;
    closeWorkflows();
    setView(patient.stage);
    setTarget(patient);
  }

  function runAction(patient: Patient) {
    const action = actionLabel(patient);
    if (action === "Pharmacy" || action === "Billing") return goToVisit(patient);
    open(patient);
    setDirect(true);
    if (action === "Triage") setTriageOpen(true);
    if (action === "Consult") setConsultOpen(true);
    if (action === "Edit") setEditOpen(true);
  }

  async function openResult(row: PatientRow, shortcut = false) {
    pending.current?.abort();
    const request = new AbortController();
    pending.current = request;
    try {
      const patient = await loadRecord(row, request.signal);
      if (request.signal.aborted) return;
      if (view !== "patients") setQuery("");
      // A changed visit should be reviewed before acting on its new stage.
      if (shortcut && (row.noVisits || patient.stage === row.stage) && actionLabel(patient) === actionLabel(row)) runAction(patient);
      else open(patient);
    } catch {
      if (!request.signal.aborted) setNotice("Couldn’t open this patient record. Please try again.");
    }
  }

  const register = can(["Reception"]) ? () => { pending.current?.abort(); setRegistrationOpen(true); } : undefined;
  const shortcuts = { onAction: runAction, actionLabel };
  const updatePriority = (patient: Patient, priority: Priority) => {
    if (patient.visitId && patient.visitVersion) void mutate("PATCH", `/api/visits/${patient.visitId}`, { version: patient.visitVersion, priority: priority.toUpperCase() }, `${patient.name} priority updated`);
  };
  const dispense = (patient: Patient, prescription: Prescription) => {
    if (patient.visitId && patient.visitVersion && prescription.id) void mutate("POST", `/api/visits/${patient.visitId}/dispense`, { version: patient.visitVersion, prescriptionId: prescription.id }, "Prescription dispensed");
  };
  const pay = (patient: Patient) => {
    if (patient.visitId && patient.visitVersion && patient.invoiceVersion) void mutate("POST", `/api/visits/${patient.visitId}/payment`, { visitVersion: patient.visitVersion, invoiceVersion: patient.invoiceVersion, method: "CASH" }, `${patient.name} paid and discharged`);
  };

  const content = view === "overview"
    ? <OverviewView data={data} role={role} dateLabel={dateLabel} onView={setView} onSelect={open} onRegister={register} {...shortcuts} />
    : view === "patients"
      ? <PatientsView key={query} version={data.generatedAt} query={query} clearSearch={() => setQuery("")}
        onSelect={openResult} onRegister={register} actionLabel={actionLabel} onAction={patient => void openResult(patient, true)} />
      : view === "queue"
        ? <QueueView patients={queue} onSelect={open} onTriage={runAction} onPriority={updatePriority} busy={busy} can={can} />
        : view === "triage"
          ? <TriageView patients={data.patients} onSelect={can(["Nurse"]) ? runAction : open} />
          : view === "consultation"
            ? <ConsultationView patients={data.patients} onSelect={open} can={can} onConsult={can(["Doctor"]) ? runAction : undefined} />
            : view === "pharmacy"
              ? <PharmacyView data={worklist} onSelect={open} can={can} onDispense={dispense} busy={busy} />
              : view === "billing"
                ? <BillingView data={worklist} onSelect={open} can={can} onPay={pay} busy={busy} total={total} />
                : view === "audit"
                  ? <AuditView data={data} />
                  : <ReferenceSectionView view={view} data={data} onSelect={open} {...shortcuts} />;

  const modalOpen = Boolean(active || registrationOpen);
  const formProps = {
    busy,
    onClose: direct ? closeWorkflows : closeForm,
    error: formError ? { message: formError, dismiss: () => setFormError("") } : undefined,
  };
  return <>
    <AppShell view={view} setView={setView} role={role} displayName={displayName} version={data.generatedAt} onSelect={openResult} query={query} setQuery={setQuery} queueCount={queue.length} modalOpen={modalOpen}>
      {content}
    </AppShell>
    {!modalOpen && notice && <div className="live-notice" role="status">{notice}<button aria-label="Dismiss message" onClick={() => setNotice("")}><X size={18} /></button></div>}
    {active && !triageOpen && !consultOpen && !editOpen && <PatientDrawer patient={active} onClose={closeWorkflows} onEdit={() => setEditOpen(true)} onTriage={() => setTriageOpen(true)} onConsult={() => setConsultOpen(true)} onView={() => goToVisit(active)} can={can} />}
    {registrationOpen && <PatientRegistrationDialog departments={data.departments} {...formProps} onSave={(form) => void mutate("POST", "/api/patients", form, `${form.firstName} ${form.lastName} registered`)} />}
    {active && editOpen && <PatientEditDialog patient={active} {...formProps} onSave={(form) => { if (active.patientVersion) void mutate("PATCH", `/api/patients/${active.id}`, { ...form, version: active.patientVersion }, `${active.name} demographics updated`); }} />}
    {active && triageOpen && <TriageDialog {...formProps} patient={active} onSave={(form) => { if (active.visitId && active.visitVersion) void mutate("POST", `/api/visits/${active.visitId}/triage`, { version: active.visitVersion, temperature: Number(form.temperature), bloodPressure: form.bloodPressure, heartRate: Number(form.heartRate), oxygenSat: Number(form.spo2), symptoms: form.symptoms, notes: form.notes, priority: form.priority.toUpperCase() }, `${active.name} advanced to consultation`); }} />}
    {active && consultOpen && <ConsultationDialog {...formProps} patient={active} data={data} onSave={(form) => { if (active.visitId && active.visitVersion) void mutate("POST", `/api/visits/${active.visitId}/consultation`, { ...form, version: active.visitVersion }, `${active.name} consultation completed`); }} />}
  </>;
}
