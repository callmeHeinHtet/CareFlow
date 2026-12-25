import { ArrowRight, ClipboardList } from "lucide-react";
import type { ReactNode } from "react";
import type { Patient, Priority } from "../../lib/types";
import { priorityLabel, stageLabel, stageOrder } from "./constants";

export function PriorityBadge({ priority }: { priority: Priority }) {
  return <span className={`priority priority-${priority}`}><span className="priority-dot" aria-hidden="true" />{priorityLabel[priority]}</span>;
}

export function Masthead({ title, detail, action }: { title: string; detail?: string; action?: ReactNode }) {
  return <div className="masthead"><div><h1>{title}</h1>{detail && <p className="muted masthead-detail">{detail}</p>}</div>{action}</div>;
}

export function EmptyState({ text, action }: { text: string; action?: ReactNode }) {
  return <div className="empty-state"><ClipboardList size={20} aria-hidden="true" /><div><strong>{text}</strong>{action}</div></div>;
}

export function PatientJourney({ patient }: { patient: Patient }) {
  const current = stageOrder.indexOf(patient.stage === "waiting" ? "registration" : patient.stage);
  return <div className="patient-journey" aria-label={`Journey current stage ${stageLabel[patient.stage]}`}>{stageOrder.map((stage, index) => <div className={`journey-step ${index < current ? "done" : ""} ${index === current ? "current" : ""}`} key={stage}><span className="journey-marker">{index < current ? "✓" : String(index + 1).padStart(2, "0")}</span><span>{index === 0 ? "Reception" : stageLabel[stage]}</span></div>)}</div>;
}

export function PatientLink({ patient, onSelect }: { patient: Patient; onSelect: (patient: Patient) => void }) {
  return <button className="patient-link" onClick={() => onSelect(patient)}><strong>{patient.name}</strong><small>{patient.queueNumber} · {patient.department}</small></button>;
}

export function RowArrow() { return <ArrowRight size={16} aria-hidden="true" />; }
