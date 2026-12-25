import { ArrowRight, CalendarDays, ChevronRight, HeartPulse, ListFilter, PackageOpen, Pill, Plus, Receipt, Stethoscope } from "lucide-react";
import { useState } from "react";
import { highPriority, orderQueue, recentVisitLimit } from "../../lib/visit-list";
import type { DemoState, Patient, Role, Stage } from "../../lib/types";
import { stageLabel, type ViewId } from "./constants";
import { EmptyState, ListTabs, VisitList } from "./ui";

type Props = {
  onSelect: (patient: Patient) => void;
  onAction: (patient: Patient) => void;
  actionLabel: (patient: Patient) => string | undefined;
  data: DemoState;
  role: Role;
  dateLabel: string;
  onView: (view: ViewId) => void;
  onRegister?: () => void;
};

const worklists = [
  { id: "triage", label: "Triage", icon: HeartPulse, role: "Nurse" },
  { id: "consultation", label: "Consultations", icon: Stethoscope, role: "Doctor" },
  { id: "pharmacy", label: "Pharmacy", icon: Pill, role: "Pharmacy" },
  { id: "billing", label: "Billing", icon: Receipt, role: "Cashier" },
] as const;

const stages: Stage[] = ["waiting", "triage", "consultation", "pharmacy", "billing"];
const atStage = (patient: Patient, stage: Stage) => patient.stage === stage || (stage === "waiting" && patient.stage === "registration");

export function OverviewView({ data, onView, onSelect, onAction, actionLabel, onRegister, dateLabel, role }: Props) {
  const [tab, setTab] = useState<"active" | "priority" | "discharged">("active");
  const [stage, setStage] = useState<Stage | "">("");
  const { patients } = data;
  const active = orderQueue(patients.filter(patient => patient.stage !== "discharged"));
  const discharged = patients.filter(patient => patient.stage === "discharged");
  const urgent = active.filter(highPriority);
  const tabs = [
    { id: "active", label: "Active", rows: active },
    { id: "priority", label: "High priority", rows: urgent },
    { id: "discharged", label: "Discharged", rows: discharged },
  ] as const;
  const rows = tabs.find(item => item.id === tab)!.rows;
  const shown = rows.filter(patient => !stage || atStage(patient, stage));
  const lowStock = data.inventory.filter(item => item.stock <= item.reorderAt);
  const shortcut = worklists.find(item => item.role === role);
  return <>
    <div className="masthead overview-head">
      <div><h1>Clinic overview</h1>
        <p className="masthead-detail">
          <CalendarDays />{dateLabel}
          {patients.length === recentVisitLimit && <span>Latest {recentVisitLimit} visits</span>}
          <span>Fictional records only</span>
        </p>
      </div>
      <div className="row-actions">
        <button className="secondary-button" onClick={() => onView("queue")}>Open queue <ArrowRight size={16} /></button>
        {onRegister && <button className="primary-button" onClick={onRegister}><Plus size={18} />Register patient</button>}
        {shortcut && <button className="primary-button" onClick={() => onView(shortcut.id)}><shortcut.icon size={18} />{shortcut.label}</button>}
      </div>
    </div>
    <div className="overview-grid">
      <section className="work-surface visit-board" aria-label="Visit board">
        <div className="board-controls">
          <ListTabs choices={tabs} value={tab} onChange={id => { setTab(id); setStage(""); }} label="Visit status" />
          {tab !== "discharged" && <label className="list-select">
            <ListFilter size={17} />
            <select aria-label="Filter by stage" value={stage} onChange={event => setStage(event.target.value as Stage | "")}>
              <option value="">All stages</option>
              {stages.map(value => <option key={value} value={value}>{stageLabel[value]} ({rows.filter(patient => atStage(patient, value)).length})</option>)}
            </select>
          </label>}
        </div>
        {shown.length ? <VisitList patients={shown} onSelect={onSelect} onAction={onAction} actionLabel={actionLabel} /> :
          <EmptyState text={stage ? "No visits at this stage" : tab === "priority" ? "No urgent or critical visits" : tab === "active" ? "No active visits" : "No discharged patients"}
            action={stage && <button className="text-button" onClick={() => setStage("")}>Show all stages</button>} />}
      </section>
      <aside className="overview-side">
        <section className="work-surface shortcuts">
          <h2>Worklists</h2>
          {worklists.map(({ id, icon: Icon, label }) => <button key={id} onClick={() => onView(id)}>
            <Icon aria-hidden="true" />
            {label}
            <strong>{active.filter(patient => patient.stage === id || (id === "triage" && patient.stage === "waiting")).length}</strong>
            <ChevronRight aria-hidden="true" />
          </button>)}
          {lowStock.length > 0 && <button className="stock-alert" onClick={() => onView("pharmacy")}>
            <PackageOpen size={19} />{lowStock.length} low-stock {lowStock.length === 1 ? "item" : "items"}<ArrowRight size={16} />
          </button>}
        </section>
        <section className="work-surface capacity">
          <button onClick={() => onView("departments")}><span>Department capacity</span><ArrowRight size={18} /></button>
          {data.departments.map(({ id, name, capacity }) => {
            const used = active.filter(patient => patient.department === name).length;
            return <div key={id}>
              <span>{name}</span>
              <progress aria-label={name} max={Math.max(1, capacity)} value={used} />
              <span className="mono">{used} / {capacity}</span>
            </div>;
          })}
        </section>
      </aside>
    </div>
  </>;
}
