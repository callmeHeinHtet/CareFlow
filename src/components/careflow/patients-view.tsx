"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Download, Plus } from "lucide-react";
import type { Patient } from "../../lib/types";
import { EmptyState, Masthead, PriorityBadge } from "./ui";

type PatientFilter = "all" | "active" | "review";

export function PatientsView({ patients, query, onSelect, onRegister, canRegister }: { patients: Patient[]; query: string; onSelect: (patient: Patient) => void; onRegister: () => void; canRegister: boolean }) {
  const [filter, setFilter] = useState<PatientFilter>("all");
  const filtered = useMemo(() => patients.filter((patient) => {
    if (filter === "active") return patient.stage !== "discharged";
    if (filter === "review") return patient.priority === "critical" || patient.priority === "urgent";
    return true;
  }), [filter, patients]);

  const exportList = () => {
    const rows = [["Queue", "Patient", "Department", "Priority", "Stage"], ...filtered.map((patient) => [patient.queueNumber, patient.name, patient.department, patient.priority, patient.stage])];
    const csv = rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "careflow-fictional-patients.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return <>
    <Masthead title="Patients" detail="Select a patient to review their visit and care history." action={<div className="row-actions"><button className="secondary-button" onClick={exportList}><Download size={16} />Export CSV</button>{canRegister && <button className="primary-button" onClick={onRegister}><Plus size={16} />Add patient</button>}</div>} />
    <div className="filter-bar" role="group" aria-label="Filter patients">
      <button className={`filter-chip ${filter === "all" ? "active" : ""}`} aria-pressed={filter === "all"} onClick={() => setFilter("all")}>All patients <span>{patients.length}</span></button>
      <button className={`filter-chip ${filter === "active" ? "active" : ""}`} aria-pressed={filter === "active"} onClick={() => setFilter("active")}>Active visits <span>{patients.filter((patient) => patient.stage !== "discharged").length}</span></button>
      <button className={`filter-chip ${filter === "review" ? "active" : ""}`} aria-pressed={filter === "review"} onClick={() => setFilter("review")}>Needs review <span>{patients.filter((patient) => patient.priority === "critical" || patient.priority === "urgent").length}</span></button>
      {query && <span className="muted">Matching “{query}”</span>}
    </div>
    <section className="patient-files" aria-label="Patient files">
      {filtered.length ? filtered.map(patient => (
        <button className={`patient-row stage-${patient.stage}`} key={patient.visitId ?? patient.id} onClick={() => onSelect(patient)}>
          <span className="file-tab mono">{patient.queueNumber}</span>
          <span className="file-paper">
            <span className="file-heading"><strong>{patient.name}</strong><ArrowRight size={17} /></span>
            <span className="file-demo">{patient.age} years · {patient.sex} · {patient.department}</span>
            <span className="file-state"><PriorityBadge priority={patient.priority} /><span>{patient.stage}</span></span>
          </span>
        </button>
      )) : <EmptyState text="No patients match these filters." />}
    </section>
  </>;
}
