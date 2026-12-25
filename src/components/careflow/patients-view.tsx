import { useState } from "react";
import { Download, ListFilter, Plus, X } from "lucide-react";
import type { Patient } from "../../lib/types";
import { highPriority } from "../../lib/visit-list";
import { VisitList, EmptyState, Masthead } from "./ui";

type Props = {
  patients: Patient[];
  query: string;
  onSelect: (patient: Patient) => void;
  onRegister: () => void;
  canRegister: boolean;
  clearSearch: () => void;
};

export function PatientsView({ patients, query, onSelect, onRegister, canRegister, clearSearch }: Props) {
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("name");
  const choices = [
    { id: "all", label: "All", rows: patients },
    { id: "active", label: "Active", rows: patients.filter(patient => patient.stage !== "discharged") },
    { id: "priority", label: "High priority", rows: patients.filter(highPriority) },
    { id: "discharged", label: "Discharged", rows: patients.filter(patient => patient.stage === "discharged") },
  ];
  const rows = choices.find(choice => choice.id === filter)!.rows;
  const filtered = sort === "name" ? [...rows].sort((a, b) => a.name.localeCompare(b.name)) : rows;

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
    <Masthead title="Patients" detail="Select a name to open the patient record." action={<div className="row-actions">
      <button className="secondary-button" disabled={!filtered.length} onClick={exportList}><Download size={16} />Export CSV</button>
      {canRegister && <button className="primary-button" onClick={onRegister}><Plus size={17} />Register patient</button>}
    </div>} />
    <section className="work-surface visit-board directory-board" aria-label="Patient records">
      {query && <div className="matching-visits"><span>Results for “{query}”</span>
        <button className="text-button" onClick={clearSearch}>Clear <X size={16} /></button>
      </div>}
      <div className="board-controls">
        <div className="list-tabs" role="group" aria-label="Filter patients">
          {choices.map(item => <button key={item.id} aria-pressed={filter === item.id} onClick={() => setFilter(item.id)}>
            {item.label}<span>{item.rows.length}</span>
          </button>)}
        </div>
        <label className="list-select">
          <ListFilter size={17} />
          <select aria-label="Sort patients" value={sort} onChange={event => setSort(event.target.value)}>
            <option value="name">Name A–Z</option><option value="newest">Latest arrival</option>
          </select>
        </label>
      </div>
      {filtered.length ? <VisitList patients={filtered} directory onSelect={onSelect} /> :
        <EmptyState text="No patients match these filters." action={
          <button className="text-button" onClick={() => { setFilter("all"); clearSearch(); }}>Show all patients</button>
        } />}
    </section>
  </>;
}
