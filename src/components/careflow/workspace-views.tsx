import { AlertTriangle, ClipboardList, HeartPulse, Pill, ShieldCheck, Stethoscope } from "lucide-react";
import { useState } from "react";
import type { DemoState, Patient, Prescription, Priority, Role } from "../../lib/types";
import { priorityLabel } from "./constants";
import { EmptyState, Masthead, PatientLink, PriorityBadge, RowArrow } from "./ui";

type Common = { patients: Patient[]; onSelect: (patient: Patient) => void; can: (roles: Role[]) => boolean };
type PriorityProps = { busy: boolean; onPriority: (patient: Patient, priority: Priority) => void };

function PriorityEditor({ patient, busy, onPriority }: PriorityProps & { patient: Patient }) {
  const [priority, setPriority] = useState(patient.priority);
  return <div className="priority-editor">
    <select data-priority={priority} aria-label={`Priority for ${patient.name}`} value={priority} disabled={busy} onChange={(event) => setPriority(event.target.value as Priority)}>
      {Object.entries(priorityLabel).reverse().map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select>
    <button className="secondary-button compact" disabled={busy || priority === patient.priority} onClick={() => onPriority(patient, priority)}>Update</button>
  </div>;
}

export function QueueView({ patients, onSelect, can, onTriage, onPriority, busy }: Common & PriorityProps & { onTriage: (patient: Patient) => void }) {
  const canTriage = can(["Nurse", "Reception"]);
  return <>
    <Masthead title="Patient Queue" detail="Visits appear in order of priority, then arrival time."
      action={<span className="queue-summary"><span className="status-dot" />{patients.length} waiting</span>} />
    <section className="queue-board" aria-label="Waiting room">
      {patients.length ? patients.map((patient, index) => <article className="queue-table-row" key={patient.visitId ?? patient.id}>
        <button className="token-display" onClick={() => onSelect(patient)}>
          <span>{index === 0 ? "Up next" : `Position ${String(index + 1).padStart(2, "0")}`}</span>
          <strong className="mono">{patient.queueNumber}</strong>
        </button>
        <div className="waiting-person">
          <button onClick={() => onSelect(patient)}><strong>{patient.name}</strong> <RowArrow /></button>
          <span>{patient.department}</span>
          <small>Arrived <time className="mono">{patient.arrival}</time></small>
        </div>
        <div className="waiting-action">
          {canTriage ? <>
            <PriorityEditor key={patient.priority} patient={patient} busy={busy} onPriority={onPriority} />
            <button className="primary-button" onClick={() => onTriage(patient)}>Send to triage <RowArrow /></button>
          </> : <PriorityBadge priority={patient.priority} />}
        </div>
      </article>) : <EmptyState text="No patients are waiting for triage." />}
    </section>
  </>;
}

function Checklist({ title, icon, items }: { title: string; icon: React.ReactNode; items: string[] }) {
  return <aside className="checklist">
    <div className="checklist-title">{icon}<h2>{title}</h2></div>
    <ol>{items.map((item, index) => <li key={item}><span className="mono" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>{item}</li>)}</ol>
  </aside>;
}

function VisitList({ patients, onSelect, stage, disabled }: Pick<Common, "patients" | "onSelect"> & { stage: "triage" | "consultation"; disabled?: boolean }) {
  return <section className="work-surface chart-pad" data-stage={stage}>
    <div className="surface-heading">{stage === "triage" ? <ClipboardList size={19} /> : <Stethoscope size={19} />}<h2>Ready for {stage}</h2><span>{patients.length} {patients.length === 1 ? "patient" : "patients"}</span></div>
    {patients.length ? patients.map((patient) => <button key={patient.visitId ?? patient.id} className="work-row" disabled={disabled}
      title={disabled ? "Only doctors can open a consultation." : undefined} onClick={() => onSelect(patient)}>
      <span className="chart-line"><span className="mono">{patient.queueNumber}</span><strong>{patient.name}</strong><PriorityBadge priority={patient.priority} />{!disabled && <RowArrow />}</span>
      <span className="chart-note"><span>Arrival</span>{patient.arrival} · {patient.department}</span>
      <span className="chart-note"><span>Symptoms</span>{patient.symptoms}</span>
      {patient.allergies.length > 0 && <span className="chart-note chart-allergy"><span>Allergies</span>{patient.allergies.join(", ")}</span>}
      {stage === "consultation" && patient.triageNotes && <span className="chart-note"><span>Triage</span>{patient.triageNotes}</span>}
      {stage === "consultation" && patient.vitals && <span className="recorded-vitals">
        <span>Temp <b>{patient.vitals.temperature} °C</b></span>
        <span>BP <b>{patient.vitals.bloodPressure}</b></span>
        <span>HR <b>{patient.vitals.heartRate} bpm</b></span>
        <span>SpO₂ <b>{patient.vitals.spo2}%</b></span>
      </span>}
    </button>) : <EmptyState text={`No patients are waiting for ${stage}.`} />}
  </section>;
}

export function TriageView({ patients, onSelect }: Pick<Common, "patients" | "onSelect">) {
  const list = patients.filter((patient) => ["waiting", "triage"].includes(patient.stage));
  return <>
    <Masthead title="OPD Schedule" detail="Record observations before the patient sees a doctor." />
    <div className="workspace-grid">
      <VisitList patients={list} onSelect={onSelect} stage="triage" />
      <Checklist title="Triage checklist" icon={<HeartPulse size={20} />} items={["Confirm identity and allergies", "Record four vital signs", "Document reported symptoms", "Set priority using clinical judgment"]} />
    </div>
  </>;
}

export function ConsultationView({ patients, onSelect, can }: Pick<Common, "patients" | "onSelect" | "can">) {
  const list = patients.filter((patient) => patient.stage === "consultation");
  return <>
    <Masthead title="Consultation" detail={can(["Doctor"]) ? "Review triage notes and record findings, prescriptions and orders." : "Only doctors can open a consultation."} />
    <div className="workspace-grid">
      <VisitList patients={list} onSelect={onSelect} stage="consultation" disabled={!can(["Doctor"])} />
      <Checklist title="Consultation checklist" icon={<Stethoscope size={20} />} items={["Review triage observations", "Record findings and diagnosis", "Prescribe from available stock", "Request labs and follow-up"]} />
    </div>
  </>;
}

type DispenseProps = { onDispense: (patient: Patient, prescription: Prescription) => void; busy: boolean };
export function PharmacyView({ data, onSelect, can, onDispense, busy }: Pick<Common, "onSelect" | "can"> & DispenseProps & { data: DemoState }) {
  const list = data.patients.filter((patient) => patient.stage === "pharmacy");
  const stockScale = Math.max(1, ...data.inventory.map((item) => Math.max(item.stock, item.reorderAt)));
  const lowStock = data.inventory.filter((item) => item.stock <= item.reorderAt).length;
  return <>
    <Masthead title="Inventory" detail="Check allergies and stock before dispensing medication."
      action={lowStock > 0 && <span className="status-label warning"><Pill size={16} />{lowStock} low-stock {lowStock === 1 ? "item" : "items"}</span>} />
    <div className="workspace-grid pharmacy-grid">
      <section className="work-surface rx-pad">
        <div className="surface-heading"><span className="rx-mark" aria-hidden="true">℞</span><h2>Prescription queue</h2><span>{list.length} {list.length === 1 ? "patient" : "patients"}</span></div>
        {list.length ? list.map((patient) => {
          const pending = patient.prescriptions.filter((rx) => rx.status === "ordered");
          return <div className="prescription" key={patient.visitId ?? patient.id}>
            <div className="prescription-head">
              <PatientLink patient={patient} onSelect={onSelect} />
              <span>{pending.length} pending</span>
            </div>
            {patient.allergies.length > 0 && <div className="allergy-warning"><AlertTriangle size={16} /><span><strong>Allergies</strong> {patient.allergies.join(", ")}</span></div>}
            {pending.map((rx) => {
              const medicine = data.inventory.find((item) => item.id === rx.medicineId);
              if (!medicine) return <p key={rx.id ?? rx.medicineId} className="stock-low">Medication unavailable in inventory</p>;
              return <div className="med-row" key={rx.id ?? rx.medicineId}>
                <i className="dose" data-form={medicine.form} aria-hidden="true" />
                <div><strong>{medicine.name}</strong><small>{rx.directions} · {rx.quantity} {rx.quantity === 1 ? "unit" : "units"}</small></div>
                <span className={medicine.stock <= medicine.reorderAt ? "stock-low" : "stock-ok"}>{medicine.stock} in stock</span>
                <button className="primary-button compact" disabled={!can(["Pharmacy"]) || busy} onClick={() => onDispense(patient, rx)}>Dispense</button>
              </div>;
            })}
          </div>;
        }) : <EmptyState text="No prescriptions are waiting." />}
      </section>
      <section className="inventory">
        <div className="surface-heading"><h2>Medication stock</h2><span>Units</span></div>
        {data.inventory.length ? data.inventory.map((item) => <div className="inventory-row" key={item.id}>
          <i className="dose" data-form={item.form} aria-hidden="true" />
          <div>
            <strong>{item.name}</strong>
            <small>{item.form} · <span className="expiry">Expiry {item.expiry}</span></small>
            <div className="shelf-meter" aria-hidden="true">
              <span className={item.stock <= item.reorderAt ? "below-target" : ""} style={{ width: `${100 * item.stock / stockScale}%` }} />
              <i style={{ left: `${100 * item.reorderAt / stockScale}%` }} />
            </div>
            <small>Reorder at {item.reorderAt} units</small>
          </div>
          {item.stock <= item.reorderAt ? <span className="stock-low">Low <span className="mono">{item.stock}</span></span> : <span className="mono">{item.stock}</span>}
        </div>) : <EmptyState text="No medications in stock." />}
      </section>
    </div>
  </>;
}

type BillingProps = { data: DemoState; onPay: (patient: Patient) => void; busy: boolean; total: (patient: Patient) => number };
export function BillingView({ data, onSelect, can, onPay, busy, total }: Pick<Common, "onSelect" | "can"> & BillingProps) {
  const list = data.patients.filter((patient) => patient.stage === "billing");
  const collected = data.patients.filter((patient) => patient.billing.status === "paid").reduce((sum, patient) => sum + total(patient), 0);
  return <>
    <Masthead title="Billing" detail="Check the charges. Marking the invoice paid discharges the patient."
      action={<span className="billing-total"><small>Collected across visits</small><strong className="mono">{collected.toLocaleString()} MMK</strong></span>} />
    <div className="billing-list">
      {list.length ? list.map((patient) => <section className="work-surface invoice" key={patient.visitId ?? patient.id}>
        <header className="invoice-head">
          <div><span className="mono">CareFlow / OPD</span><h2>Patient invoice</h2></div>
          <span className="unpaid-stamp">Unpaid</span>
        </header>
        <div className="invoice-patient"><PatientLink patient={patient} onSelect={onSelect} /></div>
        <div className="line-items">
          <div className="charge-heading"><span>Service</span><span>Amount</span></div>
          <div><span>Consultation</span><span className="mono">{patient.billing.consultation.toLocaleString()} MMK</span></div>
          <div><span>Labs <small>({patient.labs.length})</small></span><span className="mono">{patient.billing.labs.toLocaleString()} MMK</span></div>
          <div><span>Medication</span><span className="mono">{patient.billing.medication.toLocaleString()} MMK</span></div>
        </div>
        <div className="invoice-total">
          <span>Total due</span>
          <strong className="mono">{total(patient).toLocaleString()} MMK</strong>
          <button className="primary-button" disabled={!can(["Cashier"]) || busy} onClick={() => onPay(patient)}>Mark paid</button>
        </div>
      </section>) : <EmptyState text="No invoices awaiting payment." />}
    </div>
  </>;
}

export function AuditView({ data }: { data: DemoState }) {
  return <>
    <Masthead title="Daily Summary" detail="Recent activity visible to your role, newest first."
      action={<span className="status-label"><ShieldCheck size={16} />{data.audit.length} {data.audit.length === 1 ? "event" : "events"}</span>} />
    <section className="work-surface audit-list">
      {data.audit.length ? data.audit.map((item) => <div className="audit-row" key={item.id}>
        <time className="mono" dateTime={item.timestamp}>{item.timestamp.includes("T") ? <>
          {new Date(item.timestamp).toLocaleTimeString("en-GB", { timeStyle: "short" })}
          <small>{new Date(item.timestamp).toLocaleDateString("en-GB", { dateStyle: "medium" })}</small>
        </> : item.timestamp}</time>
        <div className="audit-event"><strong>{item.action}</strong><p>{item.actor} · {item.role}</p><small>{item.details}</small></div>
      </div>) : <EmptyState text="No activity to show." />}
    </section>
  </>;
}
