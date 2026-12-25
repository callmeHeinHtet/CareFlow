import { useState } from "react";
import {
  Database, FileCheck2, FlaskConical, KeyRound, ListOrdered,
  LockKeyhole, Search, ShieldCheck, Stethoscope,
} from "lucide-react";
import type { DemoState } from "../../lib/types";
import { stageLabel, viewCopy } from "./constants";
import { EmptyState, Masthead } from "./ui";

type Props = { data: DemoState };

function Appointments({ data: { patients } }: Props) {
  const [filter, setFilter] = useState<"All visits" | "In clinic" | "Discharged">("All visits");
  const visits = [...patients].sort((a, b) => a.arrival.localeCompare(b.arrival));
  const lists = {
    "All visits": visits,
    "In clinic": visits.filter(p => p.stage !== "discharged"),
    Discharged: visits.filter(p => p.stage === "discharged"),
  };
  const shown = lists[filter];

  return <section className="work-surface">
    <header className="surface-heading"><h2>Arrival log</h2><span>Time in UTC</span></header>
    <div className="log-tabs" role="group" aria-label="Filter visits">
      {(Object.keys(lists) as (keyof typeof lists)[]).map(label =>
        <button key={label} aria-pressed={filter === label} onClick={() => setFilter(label)}>
          {label} <span className="mono">{lists[label].length}</span>
        </button>)}
    </div>
    {shown.length ? <ol className="arrival-log">
      {shown.map(p => <li key={p.visitId ?? p.id} className={`stage-${p.stage}`}>
        <time className="mono">{p.arrival}</time>
        <div><strong>{p.name}</strong><small>{p.queueNumber} · {p.department}</small></div>
        <span>{stageLabel[p.stage]}</span>
      </li>)}
    </ol> : <EmptyState text="No visits in this group." />}
  </section>;
}

function Services({ data: { services } }: Props) {
  return <section className="work-surface">
    <header className="surface-heading"><h2>Fee schedule</h2><span>{services.length} active services</span></header>
    {(["CONSULTATION", "LAB"] as const).map(type => {
      const group = services.filter(service => service.type === type);
      const Icon = type === "LAB" ? FlaskConical : Stethoscope;
      return <section key={type} className="fee-group">
        <h3><Icon size={18} />{type === "LAB" ? "Laboratory" : "Consultation"} ({group.length})</h3>
        <dl>{group.map(service => <div key={service.id}>
          <dt><strong>{service.name}</strong><small>{service.code} · {service.department ?? "All departments"}</small></dt>
          <dd className="mono">{service.unitPrice.toLocaleString()} MMK</dd>
        </div>)}</dl>
      </section>;
    })}
  </section>;
}

function Staff({ data: { staff } }: Props) {
  const [search, setSearch] = useState("");
  const matches = staff.filter(member =>
    [member.displayName, member.role, member.department ?? "Cross-department", member.employeeNumber]
      .join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  const statuses = { ACTIVE: "Active", ON_LEAVE: "On leave", ENDED: "Ended" };

  return <>
    <div className="roster-tools">
      <label><Search size={17} /><input type="search" aria-label="Find staff" placeholder="Name, role, department or ID" value={search} onChange={e => setSearch(e.target.value)} /></label>
      <span aria-live="polite">{matches.length} of {staff.length} staff · {staff.filter(m => m.status === "ACTIVE").length} active · {staff.filter(m => m.role === "Admin").length} admin</span>
    </div>
    {matches.length ? <ul className="staff-badges">
      {matches.map(member => <li className="work-surface" key={member.id}>
        <header><span>{member.role}</span><span className="mono">{member.employeeNumber}</span></header>
        <div>
          <span aria-hidden="true">{member.displayName.replace(/^Dr\.\s*/, "").split(/\s+/).slice(0, 2).map(word => word[0]).join("")}</span>
          <div><h2>{member.displayName}</h2><small>{member.department ?? "Cross-department"}</small></div>
        </div>
        <footer data-active={member.status === "ACTIVE"}>{statuses[member.status]}</footer>
      </li>)}
    </ul> : <EmptyState text="No matching staff profiles." />}
  </>;
}

function Departments({ data: { departments, patients, staff } }: Props) {
  const doctors = staff.filter(m => m.status === "ACTIVE" && m.role === "Doctor");
  return <section className="work-surface">
    <header className="surface-heading"><h2>{departments.length} departments</h2><span>{doctors.length} active doctors · {patients.length} visits</span></header>
    {departments.map(dept => {
      const assigned = doctors.filter(m => m.department === dept.name);
      const visits = patients.filter(p => p.departmentId ? p.departmentId === dept.id : p.department === dept.name);
      const active = visits.filter(p => p.stage !== "discharged").length;
      return <section className="unit-roster" key={dept.id}>
        <span className="mono">{dept.code}</span>
        <div><h3>{dept.name}</h3><small>{assigned.map(m => m.displayName).join(", ") || "No active doctor assigned"}</small></div>
        <div>
          <strong>{active} / {dept.capacity} places in use</strong>
          <div className="load-track" aria-hidden="true"><span style={{ width: percentage(active, dept.capacity) }} /></div>
          <small>{visits.length} total visits</small>
        </div>
      </section>;
    })}
  </section>;
}

function percentage(n: number, total: number) {
  return total ? `${Math.round(100 * n / total)}%` : "0%";
}

function Analytics({ data: { patients, inventory, audit } }: Props) {
  const done = patients.filter(p => p.stage === "discharged").length;
  const priority = patients.filter(p => p.priority === "urgent" || p.priority === "critical").length;
  const low = inventory.filter(m => m.stock <= m.reorderAt).length;
  const rows = [
    ["Discharged", done, patients.length, `${patients.length - done} still in clinic`],
    ["Urgent or critical", priority, patients.length, "Includes discharged visits"],
    ["Low stock", low, inventory.length, "Medicines at or below the reorder level"],
  ] as const;
  return <section className="work-surface">
    <header className="surface-heading"><h2>Activity report</h2><span>{patients.length} visits · {inventory.length} medicines</span></header>
    {rows.map(([name, count, total, note]) => <section className="report-line" key={name}>
      <div><h3>{name}</h3><small>{note}</small></div>
      <div className="load-track" aria-hidden="true"><span style={{ width: percentage(count, total) }} /></div>
      <strong className="mono">{count} / {total} · {total ? percentage(count, total) : "—"}</strong>
    </section>)}
    <footer className="policy-row"><FileCheck2 /><div><h3>Audit log</h3><small>{audit.length} recent events in the append-only record</small></div></footer>
  </section>;
}

function Settings({ data }: Props) {
  const policies = [
    [KeyRound, "Staff access", "Only invited staff can sign in. Each email sign-in requires a second verification step."],
    [Database, "Patient records", "CareFlow stores records in PostgreSQL and checks for conflicting changes before saving edits."],
    [ListOrdered, "Queue order", "Staff assign priority. Patients with the same priority appear in order of arrival."],
    [ShieldCheck, "Clinical audit", `The audit log keeps an append-only history. This view includes ${data.audit.length} recent events.`],
  ] as const;
  return <section className="work-surface">
    <header className="surface-heading"><h2>CareFlow policies</h2><span className="policy-lock"><LockKeyhole size={14} />Read only</span></header>
    {policies.map(([Icon, name, detail]) => <section key={name} className="policy-row">
      <Icon /><div><h3>{name}</h3><p className="muted">{detail}</p></div>
    </section>)}
  </section>;
}

const sections = { appointments: Appointments, services: Services, analytics: Analytics, users: Staff, departments: Departments, settings: Settings };

export function ReferenceSectionView({ view, data }: Props & { view: keyof typeof sections }) {
  const Section = sections[view];
  return <><Masthead {...viewCopy[view]} /><Section data={data} /></>;
}
