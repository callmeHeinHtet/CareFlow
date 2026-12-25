import { ArrowRight, CalendarCheck, ChevronRight, ClipboardList, Clock3, HeartPulse, Pill, Receipt, Stethoscope } from "lucide-react";
import type { ReactNode } from "react";
import type { Patient, Priority } from "../../lib/types";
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

type ListProps = {
  patients: Patient[];
  onSelect: (patient: Patient) => void;
  directory?: boolean;
};

const stageIcons = {
  waiting: Clock3, registration: Clock3, triage: HeartPulse, consultation: Stethoscope,
  pharmacy: Pill, billing: Receipt, discharged: CalendarCheck,
};

export function VisitList({ patients, onSelect, directory }: ListProps) {
  return <div className={directory ? "visits directory-visits" : "visits"}>
    <div className="visit-columns" aria-hidden="true">
      <span>Patient</span><span>Department</span><span>{directory ? "Phone" : "Arrival"}</span>
      <span>Stage</span><span>Priority</span>
    </div>
    {patients.map(patient => {
      const Icon = stageIcons[patient.stage];
      return <button className="visit patient-row" key={patient.visitId ?? patient.id}
        data-priority={patient.stage !== "discharged" ? patient.priority : undefined}
        onClick={() => onSelect(patient)}>
        <span className="visit-person">
          <strong>{patient.name}</strong>
          <small>{patient.queueNumber} · {patient.age} yrs · {patient.sex}</small>
        </span>
        <span className="visit-dept">{patient.department}</span>
        {directory ? <span className="visit-time">{patient.phone}</span> :
          <time className="visit-time"><span className="sr-only">Arrival </span>{patient.arrival}</time>}
        <span className={`visit-stage stage-${patient.stage}`}><Icon size={16} />{stageLabel[patient.stage]}</span>
        {patient.stage === "discharged" ? <span className="visit-closed">Closed</span> : <PriorityBadge priority={patient.priority} />}
        <ChevronRight className="visit-open" size={18} />
      </button>;
    })}
  </div>;
}

export function PatientLink({ patient, onSelect }: { patient: Patient; onSelect: (patient: Patient) => void }) {
  return <button className="patient-link" onClick={() => onSelect(patient)}><strong>{patient.name}</strong><small>{patient.queueNumber} · {patient.department}</small></button>;
}

export function RowArrow() { return <ArrowRight size={16} aria-hidden="true" />; }
