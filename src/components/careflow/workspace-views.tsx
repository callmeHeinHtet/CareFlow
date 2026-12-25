import { AlertTriangle, ChevronDown, Search } from "lucide-react";
import { useState } from "react";
import { orderQueue } from "../../lib/visit-list";
import type { DemoState, Patient, Prescription, Priority, Role } from "../../lib/types";
import { priorityLabel } from "./constants";
import { EmptyState, Masthead, PatientLink, PriorityBadge, RowArrow } from "./ui";

type Common = { patients: Patient[]; onSelect: (patient: Patient) => void; can: (roles: Role[]) => boolean };
type ConsultationAction = { onConsult?: (patient: Patient) => void };
type QueueActions = {
  busy: boolean;
  onTriage: (patient: Patient) => void;
  onPriority: (patient: Patient, priority: Priority) => void;
};

function QueueControls({ patient, can, busy, onPriority, onTriage }: QueueActions & Pick<Common, "can"> & { patient: Patient }) {
  const [priority, setPriority] = useState(patient.priority);
  if (!can(["Nurse", "Reception"])) return <PriorityBadge priority={patient.priority} />;

  const changed = priority !== patient.priority;
  return <div className="queue-controls">
    <select data-priority={priority} aria-label={`Priority for ${patient.name}`} value={priority} disabled={busy} onChange={(event) => setPriority(event.target.value as Priority)}>
      {Object.entries(priorityLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select>
    {changed ? <>
      <button className="secondary-button" disabled={busy} onClick={() => setPriority(patient.priority)}>Cancel</button>
      <button className="primary-button" disabled={busy} onClick={() => onPriority(patient, priority)}>Save priority</button>
    </> : can(["Nurse"]) && <button className="primary-button" disabled={busy} onClick={() => onTriage(patient)}>Send to triage</button>}
  </div>;
}

export function QueueView({ patients, onSelect, ...controls }: Common & QueueActions) {
  return <>
    <Masthead title="Patient Queue" detail={`${patients.length} waiting · Sorted by priority, then arrival`} />
    <section className="work-surface waiting-list" aria-label="Waiting room">
      {patients.length ? patients.map((patient, index) => <article className="queue-table-row" key={patient.visitId ?? patient.id}>
        <div className="queue-position">
          <span>{index === 0 ? "Up next" : `No. ${index + 1}`}</span>
          <strong className="mono">{patient.queueNumber}</strong>
        </div>
        <button className="queue-person" onClick={() => onSelect(patient)}>
          <strong>{patient.name}</strong>
          <small>{patient.department} · <span className="queue-arrival">Arrived {patient.arrival}</span></small>
        </button>
        <QueueControls key={patient.priority} patient={patient} {...controls} />
      </article>) : <EmptyState text="No patients are waiting for triage." />}
    </section>
  </>;
}

function VisitList({ patients, onSelect, onConsult, stage }: Pick<Common, "patients" | "onSelect"> & ConsultationAction & { stage: "triage" | "consultation" }) {
  return <section className="work-surface clinical-list" aria-label={`Patients waiting for ${stage}`}>
    {patients.length ? patients.map((patient) => <article key={patient.visitId ?? patient.id} className="work-row">
      <button className="case-person" onClick={() => onSelect(patient)}>
        <strong id={`case-${patient.visitId ?? patient.id}`}>{patient.name}</strong>
        <small><span className="mono">{patient.queueNumber}</span> · {patient.department} · {patient.arrival}</small>
      </button>
      <div className="clinical-notes">
        <div className="case-symptoms"><PriorityBadge priority={patient.priority} />{patient.symptoms}</div>
        {patient.allergies.length > 0 && <span className="workflow-allergy"><AlertTriangle size={16} />Allergies · {patient.allergies.join(", ")}</span>}
        {stage === "consultation" && patient.triageNotes && <small>Triage notes · {patient.triageNotes}</small>}
        {stage === "consultation" && patient.vitals && <span className="recorded-vitals">
          <span>Temp <b>{patient.vitals.temperature} °C</b></span>
          <span>BP <b>{patient.vitals.bloodPressure}</b></span>
          <span>HR <b>{patient.vitals.heartRate} bpm</b></span>
          <span>SpO₂ <b>{patient.vitals.spo2}%</b></span>
        </span>}
      </div>
      {onConsult ? <button className="primary-button consult-start" aria-describedby={`case-${patient.visitId ?? patient.id}`} onClick={() => onConsult(patient)}>
        Start consultation
      </button> : <RowArrow />}
    </article>) : <EmptyState text={`No patients are waiting for ${stage}.`} />}
  </section>;
}

export function TriageView({ patients, onSelect }: Pick<Common, "patients" | "onSelect">) {
  const list = orderQueue(patients.filter((patient) => ["waiting", "triage"].includes(patient.stage)));
  return <>
    <Masthead title="Triage" detail={`${list.length} waiting · Select a patient to review symptoms and vital signs.`} />
    <VisitList patients={list} onSelect={onSelect} stage="triage" />
  </>;
}

export function ConsultationView({ patients, onSelect, onConsult, can }: Common & ConsultationAction) {
  const list = orderQueue(patients.filter((patient) => patient.stage === "consultation"));
  return <>
    <Masthead title="Consultations" detail={can(["Doctor"]) ? "Select a name to review the patient record." : "Select a patient to view their record. Doctors can start consultations."} />
    <VisitList patients={list} onSelect={onSelect} stage="consultation" onConsult={can(["Doctor"]) ? onConsult : undefined} />
  </>;
}

type DispenseProps = { onDispense: (patient: Patient, prescription: Prescription) => void; busy: boolean };
export function PharmacyView({ data, onSelect, can, onDispense, busy }: Pick<Common, "onSelect" | "can"> & DispenseProps & { data: DemoState }) {
  const list = orderQueue(data.patients.filter((patient) => patient.stage === "pharmacy"));
  const lowStock = data.inventory.filter((item) => item.stock <= item.reorderAt);
  const inventory = [...lowStock, ...data.inventory.filter((item) => item.stock > item.reorderAt)];
  const canDispense = can(["Pharmacy"]);
  return <>
    <Masthead title="Pharmacy" detail={canDispense ? "Check allergies and stock before dispensing medication." : "Only pharmacy staff and administrators can dispense medication."} />
    <div className="pharmacy-grid">
      <section className="work-surface">
        <div className="surface-heading"><h2>Prescription queue</h2><span>{list.length} {list.length === 1 ? "patient" : "patients"}</span></div>
        {list.length ? list.map((patient) => {
          const pending = patient.prescriptions.filter((rx) => rx.status === "ordered");
          return <article id={`pharmacy-${patient.visitId ?? patient.id}`} className="prescription" key={patient.visitId ?? patient.id}>
            <div className="prescription-head">
              <PatientLink patient={patient} onSelect={onSelect} />
              <PriorityBadge priority={patient.priority} />
            </div>
            {patient.allergies.length > 0 && <p className="workflow-allergy"><AlertTriangle size={16} />Allergies · {patient.allergies.join(", ")}</p>}
            {pending.map((rx) => {
              const medicine = data.inventory.find((item) => item.id === rx.medicineId);
              if (!medicine) return <p key={rx.id ?? rx.medicineId} className="stock-low">Medication unavailable in inventory</p>;
              return <div className="med-row" key={rx.id ?? rx.medicineId}>
                <div>
                  <strong>{medicine.name}</strong>
                  <small>{rx.quantity} {rx.quantity === 1 ? "unit" : "units"} · {rx.directions}</small>
                </div>
                <span className={medicine.stock <= medicine.reorderAt ? "stock-low" : "stock-ok"}>{medicine.stock} in stock</span>
                {canDispense && <button className="primary-button" disabled={busy} onClick={() => onDispense(patient, rx)}>Dispense</button>}
              </div>;
            })}
          </article>;
        }) : <EmptyState text="No prescriptions are waiting." />}
      </section>
      <section className="work-surface">
        <div className="surface-heading"><h2>Medication stock</h2><span>{lowStock.length} low</span></div>
        {inventory.length ? inventory.map((item) => <div className="inventory-row" key={item.id}>
          <div>
            <strong>{item.name}</strong>
            <small>{item.form} · <span className="stock-expiry">Expiry {item.expiry}</span></small>
          </div>
          <div>
            <strong className={item.stock <= item.reorderAt ? "stock-low" : ""}>{item.stock <= item.reorderAt && "Low · "}{item.stock} {item.stock === 1 ? "unit" : "units"}</strong>
            <small>Reorder at {item.reorderAt}</small>
          </div>
        </div>) : <EmptyState text="No medications in stock." />}
      </section>
    </div>
  </>;
}

type BillingProps = { data: DemoState; onPay: (patient: Patient) => void; busy: boolean; total: (patient: Patient) => number };
export function BillingView({ data, onSelect, can, onPay, busy, total }: Pick<Common, "onSelect" | "can"> & BillingProps) {
  const list = data.patients.filter((patient) => patient.stage === "billing");
  const collected = data.patients.filter((patient) => patient.billing.status === "paid").reduce((sum, patient) => sum + total(patient), 0);
  const canPay = can(["Cashier"]);
  return <>
    <Masthead title="Billing" detail={canPay ? "Marking an invoice paid discharges the patient." : "Only cashiers and administrators can record payments."}
      action={<span className="billing-total">Collected <strong>{collected.toLocaleString()} MMK</strong></span>} />
    <section className="work-surface billing-panel">
      <div className="surface-heading"><h2>Unpaid invoices</h2><span>{list.length} pending</span></div>
      {list.length ? list.map((patient) => <article id={`billing-${patient.visitId ?? patient.id}`} className="invoice" key={patient.visitId ?? patient.id}>
        <PatientLink patient={patient} onSelect={onSelect} />
        <dl className="line-items">
          <div><dt>Consultation</dt><dd>{patient.billing.consultation.toLocaleString()} MMK</dd></div>
          <div><dt>Labs ({patient.labs.length})</dt><dd>{patient.billing.labs.toLocaleString()} MMK</dd></div>
          <div><dt>Medication</dt><dd>{patient.billing.medication.toLocaleString()} MMK</dd></div>
          <div><dt>Total due</dt><dd>{total(patient).toLocaleString()} MMK</dd></div>
        </dl>
        {canPay && <button className="primary-button" disabled={busy} onClick={() => onPay(patient)}>Mark paid</button>}
      </article>) : <EmptyState text="No invoices awaiting payment." />}
    </section>
  </>;
}

const activityLabels: Record<string, string> = {
  PATIENT_REGISTERED: "Patient registered",
  PATIENT_DEMOGRAPHICS_UPDATED: "Patient details updated",
  VISIT_PRIORITY_UPDATED: "Visit priority changed",
  TRIAGE_RECORDED: "Triage recorded",
  CONSULTATION_COMPLETED: "Consultation completed",
  PRESCRIPTION_DISPENSED: "Prescription dispensed",
  INVOICE_SETTLED: "Invoice paid",
};

export function AuditView({ data }: { data: DemoState }) {
  const [query, setQuery] = useState("");
  const search = query.trim().toLowerCase();
  const events = data.audit.filter((item) =>
    [activityLabels[item.action], item.actor, item.role, item.action, item.details].join(" ").toLowerCase().includes(search),
  );
  return <>
    <Masthead title="Activity log" detail="Recent activity visible to your role, newest first."
      action={<label className="audit-search"><Search size={17} /><input type="search" aria-label="Filter activity" placeholder="Find an action or staff member" value={query} onChange={(event) => setQuery(event.target.value)} /></label>} />
    <section className="work-surface audit-list" aria-label="Activity">
      {events.length ? events.map((item) => <details className="audit-row" key={item.id}>
        <summary>
          <time dateTime={item.timestamp}>{item.timestamp.includes("T") ? <>
            {new Date(item.timestamp).toLocaleTimeString("en-GB", { timeStyle: "short" })}
            <small>{new Date(item.timestamp).toLocaleDateString("en-GB", { dateStyle: "medium" })}</small>
          </> : item.timestamp}</time>
          <span>
            <strong>{activityLabels[item.action] ?? item.action}</strong>
            <small>{item.actor}{item.role && ` · ${item.role}`}</small>
          </span>
          <span className="audit-toggle">Details <ChevronDown size={17} aria-hidden="true" /></span>
        </summary>
        <div>
          {activityLabels[item.action] && <code>{item.action}</code>}
          <small>{item.details}</small>
        </div>
      </details>) : <EmptyState text={search ? "No matching activity." : "No activity to show."} />}
    </section>
  </>;
}
