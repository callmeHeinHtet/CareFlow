import { useState } from "react";
import { ChevronLeft, ChevronRight, Download, ListFilter, Plus, X } from "lucide-react";
import type { PatientFilter, PatientRow, PatientSort } from "../../lib/types";
import { searchRecords, usePatientSearch } from "./patient-search";
import { VisitList, EmptyState, ListTabs, Masthead } from "./ui";

type Props = {
  query: string;
  version: string;
  onSelect: (patient: PatientRow) => void;
  onAction: (patient: PatientRow) => void;
  actionLabel: (patient: PatientRow) => string | undefined;
  onRegister?: () => void;
  clearSearch: () => void;
};

const pageSize = 25;
const filters = [
  { id: "all", label: "All" }, { id: "active", label: "Active" },
  { id: "priority", label: "High priority" }, { id: "discharged", label: "Discharged" },
] as const;

export function PatientsView({ query, version, onSelect, onAction, actionLabel, onRegister, clearSearch }: Props) {
  const [filter, setFilter] = useState<PatientFilter>("all");
  const [sort, setSort] = useState<PatientSort>("name");
  const [offset, setOffset] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(false);
  const { results, failed, retry } = usePatientSearch({ query, filter, sort, offset, limit: pageSize }, version);
  const total = results?.counts[filter] ?? 0;
  const choices = filters.map(choice => ({ ...choice, count: results?.counts[choice.id] }));
  const goTo = (start: number) => {
    setOffset(start);
    window.scrollTo(0, 0);
  };

  async function exportList() {
    setExporting(true);
    setExportError(false);
    try {
      const rows = [["Queue", "Patient", "Department", "Priority", "Stage"]];
      for (let start = 0; start < total; start += pageSize) {
        const { items } = await searchRecords({ query, filter, sort, offset: start, limit: pageSize });
        rows.push(...items.map(patient => [patient.queueNumber || patient.medicalRecordNumber || "", patient.name, patient.department || "", patient.priority || "", patient.noVisits ? "No visits" : patient.stage]));
      }
      const csv = rows.map(row => row.map(value => `"${(value ?? "").replaceAll('"', '""')}"`).join(",")).join("\n");
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "careflow-fictional-patients.csv";
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      setExportError(true);
    } finally {
      setExporting(false);
    }
  }

  return <>
    <Masthead title="Patients" detail="Search by name, phone, MRN, queue or department." action={<div className="row-actions">
      <button className="secondary-button" disabled={!total || exporting} onClick={exportList}><Download size={16} />{exporting ? "Exporting…" : "Export CSV"}</button>
      {onRegister && <button className="primary-button" onClick={onRegister}><Plus size={17} />Register patient</button>}
    </div>} />
    {exportError && <p role="alert">Export failed. Please try again.</p>}
    <section className="work-surface visit-board directory-board" aria-label="Patient records" aria-busy={!failed && !results}>
      {query && <div className="matching-visits"><span>Results for “{query}”</span>
        <button className="text-button" onClick={clearSearch}>Clear <X size={16} /></button>
      </div>}
      <div className="board-controls">
        <ListTabs choices={choices} value={filter} label="Filter patients" onChange={id => { setFilter(id); setOffset(0); }} />
        <label className="list-select">
          <ListFilter size={17} />
          <select aria-label="Sort patients" value={sort} onChange={event => { setSort(event.target.value as PatientSort); setOffset(0); }}>
            <option value="name">Name A–Z</option><option value="newest">Latest arrival</option>
          </select>
        </label>
      </div>
      {failed ? <EmptyState text="Couldn’t load patient records." action={<button className="text-button" onClick={retry}>Try again</button>} />
        : !results ? <p className="records-loading" aria-live="polite">Searching patient records…</p>
        : results.items.length ? <VisitList patients={results.items} directory onSelect={onSelect} onAction={onAction} actionLabel={actionLabel} />
        : <EmptyState text="No patients match these filters." action={
          <button className="text-button" onClick={() => { setFilter("all"); setOffset(0); clearSearch(); }}>Show all patients</button>
        } />}
      {results && (offset > 0 || total > pageSize) && <nav className="record-pages" aria-label="Patient pages">
        <span aria-live="polite">{offset + 1}–{offset + results.items.length} of {total}</span>
        <button className="secondary-button" disabled={!offset} onClick={() => goTo(offset - pageSize)}><ChevronLeft size={16} />Previous</button>
        <button className="secondary-button" disabled={offset + pageSize >= total} onClick={() => goTo(offset + pageSize)}>Next<ChevronRight size={16} /></button>
      </nav>}
    </section>
  </>;
}
