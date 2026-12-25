import { useState, type ReactNode } from "react";
import { ListFilter, LockKeyhole, Search } from "lucide-react";
import type { DemoState, Patient, Priority, Stage } from "../../lib/types";
import { stageLabel, viewCopy } from "./constants";
import { VisitList, EmptyState, Masthead, PriorityBadge } from "./ui";

type Props = { data: DemoState };
type VisitAction = { onSelect: (patient: Patient) => void };

function Appointments({ data: { patients }, onSelect }: Props & VisitAction) {
  const [filter, setFilter] = useState("All visits");
  const [department, setDepartment] = useState("");
  const departments = [...new Set(patients.map(patient => patient.department))].sort();
  // Preserve full arrival order from the server. Display times alone omit the date.
  const arrivals = patients.filter(patient => !department || patient.department === department);
  const tabs = [
    { label: "All visits", rows: arrivals },
    { label: "In clinic", rows: arrivals.filter(patient => patient.stage !== "discharged") },
    { label: "Discharged", rows: arrivals.filter(patient => patient.stage === "discharged") },
  ];
  const shown = tabs.find(tab => tab.label === filter)!.rows;

  return <section className="work-surface visit-board" aria-label="Arrivals">
    <div className="board-controls">
      <div className="list-tabs" role="group" aria-label="Filter visits">
        {tabs.map(({ label, rows }) =>
          <button key={label} aria-pressed={filter === label} onClick={() => setFilter(label)}>
            {label}<span>{rows.length}</span>
          </button>)}
      </div>
      <label className="list-select">
        <ListFilter size={17} />
        <select aria-label="Filter by department" value={department} onChange={event => setDepartment(event.target.value)}>
          <option value="">All departments</option>
          {departments.map(name => <option key={name}>{name}</option>)}
        </select>
      </label>
    </div>
    {shown.length ? <VisitList patients={shown} onSelect={onSelect} /> :
      <EmptyState text={patients.length ? "No visits match these filters." : "No registered visits."}
        action={patients.length > 0 && <button className="text-button" onClick={() => {
          setDepartment("");
          setFilter("All visits");
        }}>Show all visits</button>} />}
  </section>;
}

type DirectoryProps = {
  title: string; placeholder: string; query: string; setQuery: (value: string) => void;
  count: number; total: number; columns: string[]; children: ReactNode;
};

function matchesQuery(query: string, ...fields: string[]) {
  return fields.join(" ").toLowerCase().includes(query.trim().toLowerCase());
}

function Directory({ title, placeholder, query, setQuery, count, total, columns, children }: DirectoryProps) {
  return <section className="work-surface directory">
    <header className="surface-heading">
      <div className="row-actions">
        <h2>{title}</h2>
        <small aria-live="polite">{query.trim() ? `${count} of ${total}` : total}</small>
      </div>
      <label className="directory-search">
        <Search size={17} aria-hidden="true" />
        <input type="search" aria-label={placeholder} placeholder={placeholder} value={query} onChange={event => setQuery(event.target.value)} />
      </label>
    </header>
    {count ? <table aria-label={title}>
      <thead><tr className="directory-labels">{columns.map(column => <th scope="col" key={column}>{column}</th>)}</tr></thead>
      <tbody>{children}</tbody>
    </table> : <EmptyState text={total ? "No matches found." : "No entries yet."}
      action={total ? <button className="text-button" onClick={() => setQuery("")}>Clear search</button> : null} />}
  </section>;
}

function Services({ data: { services } }: Props) {
  const [query, setQuery] = useState("");
  const types = { LAB: "Laboratory", CONSULTATION: "Consultation" };
  const matches = services.filter(service => matchesQuery(query,
    service.name, service.code, types[service.type], service.department ?? "All departments"));

  return <Directory title="Fee schedule" columns={["Service", "Type", "Department", "Unit price"]}
    placeholder="Find a service or code" query={query} setQuery={setQuery} count={matches.length} total={services.length}>
    {matches.map(service => <tr key={service.id}>
      <th scope="row">{service.name}<small>{service.code}</small></th>
      <td>{types[service.type]}</td>
      <td>{service.department ?? "All departments"}</td>
      <td className="directory-price">{service.unitPrice.toLocaleString("en-US")} MMK</td>
    </tr>)}
  </Directory>;
}

function Staff({ data: { staff } }: Props) {
  const [query, setQuery] = useState("");
  const statuses = { ACTIVE: "Active", ON_LEAVE: "On leave", ENDED: "Ended" };
  const matches = staff.filter(member => matchesQuery(query,
    member.displayName, member.role, member.department ?? "Unassigned", member.employeeNumber, statuses[member.status]));

  return <Directory title="Staff directory" columns={["Name", "Role", "Department", "Status"]}
    placeholder="Find a name, role or ID" query={query} setQuery={setQuery} count={matches.length} total={staff.length}>
    {matches.map(member => <tr key={member.id}>
      <th scope="row">{member.displayName}<small>{member.employeeNumber}</small></th>
      <td>{member.role}</td>
      <td>{member.department ?? "Unassigned"}</td>
      <td><span className="staff-status" data-status={member.status}>{statuses[member.status]}</span></td>
    </tr>)}
  </Directory>;
}

function Departments({ data: { departments, patients, staff } }: Props) {
  const [query, setQuery] = useState("");
  const doctors = staff.filter(member => member.status === "ACTIVE" && member.role === "Doctor");
  const matches = departments.map(dept => {
    const assigned = doctors.filter(member => member.department === dept.name).map(member => member.displayName);
    const visits = patients.filter(patient => patient.departmentId ? patient.departmentId === dept.id : patient.department === dept.name);
    return { ...dept, assigned, activeVisits: visits.filter(patient => patient.stage !== "discharged").length };
  }).filter(dept => matchesQuery(query, dept.name, dept.code, ...dept.assigned));

  return <Directory title="Department directory" columns={["Department", "Active doctors", "Active visits", "Capacity"]}
    placeholder="Department or doctor" query={query} setQuery={setQuery} count={matches.length} total={departments.length}>
    {matches.map(dept => <tr key={dept.id}>
      <th scope="row">{dept.name}{dept.code !== dept.name && <small>{dept.code}</small>}</th>
      <td>{dept.assigned.join(", ") || <span className="muted">No active doctor</span>}</td>
      <td><span className="directory-caption">Active visits </span>{dept.activeVisits}</td>
      <td><span className="directory-caption">Capacity </span>{dept.capacity}</td>
    </tr>)}
  </Directory>;
}

function ReportRow({ label, count, total }: { label: ReactNode; count: number; total: number }) {
  return <li>
    <span>{label}</span>
    <span className="report-bar" aria-hidden="true"><span style={{width: total ? `${100 * count / total}%` : "0%"}} /></span>
    <strong>{count}</strong>
  </li>;
}

function Analytics({ data: { patients, inventory } }: Props) {
  const active = patients.filter(patient => patient.stage !== "discharged");
  const low = inventory.filter(item => item.stock <= item.reorderAt);
  const stages: Stage[] = ["registration", "waiting", "triage", "consultation", "pharmacy", "billing", "discharged"];
  const priorities: Priority[] = ["critical", "urgent", "soon", "routine"];
  return <div className="visit-report">
    <section className="work-surface">
      <header className="surface-heading"><h2>Visits by stage</h2><span>{patients.length} recent {patients.length === 1 ? "visit" : "visits"}</span></header>
      <ul>{stages.map(stage => <ReportRow key={stage} label={stageLabel[stage]} total={patients.length}
        count={patients.filter(patient => patient.stage === stage).length} />)}</ul>
    </section>
    <section className="work-surface">
      <header className="surface-heading"><h2>Priority in clinic</h2><span>{active.length} active {active.length === 1 ? "visit" : "visits"}</span></header>
      <ul>{priorities.map(priority => <ReportRow key={priority} label={<PriorityBadge priority={priority} />} total={active.length}
        count={active.filter(patient => patient.priority === priority).length} />)}</ul>
    </section>
    <section className="work-surface">
      <header className="surface-heading"><h2>Low stock</h2><span>{low.length} of {inventory.length} {inventory.length === 1 ? "medicine" : "medicines"}</span></header>
      {low.length ? <dl>{low.map(item => <div key={item.id}>
        <dt>{item.name}</dt><dd>{item.stock} left · Reorder at {item.reorderAt}</dd>
      </div>)}</dl> : <p className="muted">{inventory.length ? "All medicines are above their reorder levels." : "No medicines listed."}</p>}
    </section>
  </div>;
}

function Settings() {
  return <section className="work-surface directory">
    <header className="surface-heading"><h2>Clinic policies</h2><span className="row-actions"><LockKeyhole size={15} />Read only</span></header>
    <dl className="clinic-policies">
      <div><dt>Staff access</dt><dd>Each role has its own permissions. Staff who sign in by email also verify their identity with a second step.</dd></div>
      <div><dt>Patient records</dt><dd>Use fictional details only. If someone changes a record while you edit it, reload and review their changes before saving.</dd></div>
      <div><dt>Queue order</dt><dd>Critical visits come first, followed by urgent, soon and routine visits. Arrival time breaks ties.</dd></div>
      <div><dt>Audit history</dt><dd>The activity log shows recent events available to your role. Staff cannot edit or remove recorded events.</dd></div>
    </dl>
  </section>;
}

const sections = { appointments: Appointments, services: Services, analytics: Analytics, users: Staff, departments: Departments, settings: Settings };

export function ReferenceSectionView({ view, data, onSelect }: Props & VisitAction & { view: keyof typeof sections }) {
  const Section = sections[view];
  const { title, detail } = viewCopy[view];
  return <>
    <Masthead title={title} detail={detail} />
    <Section data={data} onSelect={onSelect} />
  </>;
}
