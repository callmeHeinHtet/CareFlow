import { ArrowRight, CalendarCheck, ChevronRight, ClipboardList, Clock3, HeartPulse, Pencil, Pill, Receipt, Stethoscope } from "lucide-react";
import type { ReactNode } from "react";
import type { Patient, PatientRow, Priority } from "../../lib/types";
import { priorityLabel, stageLabel } from "./constants";

export function PriorityBadge({ priority }: { priority: Priority }) {
  return <span className={`priority priority-${priority}`}><span className="priority-dot" aria-hidden="true" />{priorityLabel[priority]}</span>;
}

export function Masthead({ title, detail, action }: { title: string; detail?: string; action?: ReactNode }) {
  return <div className="masthead"><div><h1>{title}</h1>{detail && <p className="muted masthead-detail">{detail}</p>}</div>{action}</div>;
}

export function EmptyState({ text, action }: { text: string; action?: ReactNode }) {
  return <div className="empty-state"><ClipboardList size={20} aria-hidden="true" /><div><strong>{text}</strong>{action}</div></div>;
}

type TabChoice<T> = { id: T; label: string; count?: number; rows?: readonly unknown[] };

export function ListTabs<T extends string>({ choices, value, onChange, label }: {
  choices: readonly TabChoice<T>[];
  value: T;
  onChange: (id: T) => void;
  label: string;
}) {
  const items = choices.map(item => ({ ...item, count: item.count ?? item.rows?.length ?? 0 }));
  return <>
    <div role="group" aria-label={label} className="list-tabs">
      {items.map(item => <button key={item.id} aria-pressed={value === item.id} onClick={() => onChange(item.id)}>
        {item.label}<span className={item.id === "priority" && item.count ? "attention-count" : ""}>{item.count}</span>
      </button>)}
    </div>
    <label className="list-select list-status">
      <select aria-label={label} value={value} onChange={event => onChange(event.target.value as T)}>
        {items.map(item => <option key={item.id} value={item.id}>{item.label} ({item.count})</option>)}
      </select>
    </label>
  </>;
}

type ListProps<T> = {
  patients: T[];
  onSelect: (patient: T) => void;
  onAction?: (patient: T) => void;
  actionLabel?: (patient: T) => string | undefined;
  directory?: boolean;
};

const stageIcons = {
  waiting: Clock3, registration: Clock3, triage: HeartPulse, consultation: Stethoscope,
  pharmacy: Pill, billing: Receipt, discharged: CalendarCheck,
};

const shortcuts: Record<string, typeof Pencil> = { Triage: HeartPulse, Consult: Stethoscope, Pharmacy: Pill, Billing: Receipt, Edit: Pencil };

export function VisitList<T extends PatientRow = Patient>({ patients, onSelect, directory, onAction, actionLabel }: ListProps<T>) {
  return <div className={directory ? "visits directory-visits" : "visits"}>
    <div className="visit-columns" aria-hidden="true">
      <span>Patient</span><span>Department</span><span>{directory ? "Phone" : "Arrival"}</span>
      <span>Stage</span><span>{directory ? "Priority / date" : "Priority"}</span>
      <span className="visit-action-label">Action</span>
    </div>
    {patients.map(patient => {
      const { stage, noVisits, medicalRecordNumber } = patient;
      const Icon = stage && stageIcons[stage];
      const active = !noVisits && stage !== "discharged";
      const label = onAction && actionLabel?.(patient);
      const Shortcut = (label && shortcuts[label]) || ArrowRight;
      return <div className="visit patient-row" key={patient.visitId ?? patient.id} data-priority={active ? patient.priority : undefined} data-no-visits={noVisits || undefined}>
        <button className="visit-details" onClick={() => onSelect(patient)}>
          <span className="visit-person">
            <strong>{patient.name}</strong>
            <small><span className="queue-id">{noVisits ? medicalRecordNumber ?? "No MRN" : patient.queueNumber}</span>
              {directory && !noVisits && medicalRecordNumber && <span className="visit-mrn"> · {medicalRecordNumber}</span>}
              <span className="visit-age"> · {patient.age} yrs · {patient.sex}</span>
            </small>
          </span>
          <span className="visit-dept">{noVisits ? "—" : patient.department}</span>
          {directory ? <span className="visit-time">{patient.phone}</span> :
            <time className="visit-time mono"><span className="sr-only">Arrival </span>{noVisits ? "—" : patient.arrival}</time>}
          {noVisits || !Icon ? <span className="visit-stage muted">No visits</span> :
            <span className="visit-stage"><Icon aria-hidden="true" />{stageLabel[stage]}</span>}
          {active && patient.priority ? <PriorityBadge priority={patient.priority} /> :
            directory && patient.arrivedAt ? <time className="visit-closed" dateTime={patient.arrivedAt.slice(0, 10)}>
              <span className="sr-only">Visit date </span>{patient.arrivedAt.slice(0, 10)}
            </time> : <span className="visit-closed">{noVisits ? "—" : "Closed"}</span>}
          {!label && <ChevronRight className="visit-open" size={18} aria-hidden="true" />}
        </button>
        {onAction && label && <button className="visit-action" aria-label={`${label} for ${patient.name}`} title={label} onClick={() => onAction(patient)}>
          <Shortcut size={18} aria-hidden="true" /><span>{label}</span>
        </button>}
      </div>;
    })}
  </div>;
}

export function PatientLink({ patient, onSelect }: { patient: Patient; onSelect: (patient: Patient) => void }) {
  return <button className="patient-link" onClick={() => onSelect(patient)}>
    <strong>{patient.name}</strong>
    <small><span className="queue-id">{patient.queueNumber}</span> · {patient.department}</small>
  </button>;
}

export function RowArrow() { return <ArrowRight size={16} aria-hidden="true" />; }
