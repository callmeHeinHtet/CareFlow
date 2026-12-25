import { useState } from "react";
import { ArrowUpRight, ChevronRight, History, PackageSearch, Plus, UsersRound, X } from "lucide-react";
import type { DemoState, Patient } from "../../lib/types";
import { ClinicMap } from "../auth/clinic-tour";
import { stageLabel, stageOrder } from "./constants";
import { EmptyState, PriorityBadge } from "./ui";

type Props = {
  data: DemoState;
  patients: Patient[];
  onView: (view: "queue" | "pharmacy" | "audit" | "departments") => void;
  onSelect: (patient: Patient) => void;
  onRegister?: () => void;
};
const station = (patient: Patient) => patient.stage === "waiting" ? "registration" : patient.stage;
const urgent = (p: Patient) => ["urgent", "critical"].includes(p.priority) && p.stage !== "discharged";

export function OverviewView({ data, patients, onView, onSelect, onRegister }: Props) {
  const [filter, setFilter] = useState<typeof stageOrder[number] | "all" | "priority">("all");
  const active = data.patients.filter(patient => patient.stage !== "discharged");
  const lowStock = data.inventory.filter(item => item.stock <= item.reorderAt);
  const shown = patients.filter(patient => filter === "all" || (filter === "priority" ? urgent(patient) : station(patient) === filter));
  const counts = stageOrder.map(stage => patients.filter(patient => station(patient) === stage).length);
  const title = filter === "all" ? "Visit board" : filter === "priority" ? "Priority visits" : filter === "registration" ? "Reception" : stageLabel[filter];
  const current = stageOrder.findIndex(stage => stage === filter);
  return <>
    <div className="masthead">
      <div><h1>Operations overview</h1>
        <p className="masthead-detail">{active.length} active visits · Select a station to see its patients.</p>
      </div>
      <div className="row-actions">
        <button className="secondary-button" onClick={() => onView("queue")}>Open queue <ArrowUpRight size={16} /></button>
        {onRegister && <button className="primary-button" onClick={onRegister}><Plus size={17} />Register patient</button>}
      </div>
    </div>
    <div className="floor-board">
      <section className="floor-plan" aria-label="Filter visits by station">
        <ClinicMap stop={current} counts={counts} onSelect={index => setFilter(current === index ? "all" : stageOrder[index])} />
        <div className="floor-filters">
          <button aria-pressed={filter === "all"} onClick={() => setFilter("all")}>All visits <span>{patients.length}</span></button>
          <button aria-pressed={filter === "priority"} onClick={() => setFilter("priority")}>Priority <span>{patients.filter(urgent).length}</span></button>
          <button aria-pressed={filter === "discharged"} onClick={() => setFilter("discharged")}>Discharged <span>{counts.at(-1)}</span></button>
        </div>
      </section>

      <div className="clipboard">
        <div className="clip" aria-hidden="true"><i /></div>
        <div className="chart-paper">
          <div className="chart-title">
            <h2>{title} <span>{shown.length}</span></h2>
            {filter === "all" ? <span className="chart-label">Outpatient</span> :
              <button className="text-button" onClick={() => setFilter("all")}><X size={14} />Clear filter</button>}
          </div>
          <div className="chart-records">
            {shown.length ? shown.map(patient => (
              <button className="visit" key={patient.visitId ?? patient.id} onClick={() => onSelect(patient)}>
                <span className="chart-token">{patient.queueNumber}<small>{patient.arrival}</small></span>
                <span className="chart-patient"><strong>{patient.name}</strong><small>{patient.department} · {patient.age} / {patient.sex}</small></span>
                <span className="chart-status">
                  <PriorityBadge priority={patient.priority} />
                  <small>{stageLabel[patient.stage]}</small>
                </span>
                <ChevronRight size={16} />
              </button>
            )) : <EmptyState text="No visits match this selection." />}
          </div>
        </div>
      </div>
    </div>

    <div className="desk-notes">
      <section className="work-surface capacity-panel">
        <div className="surface-heading"><h2>Clinic capacity</h2>
          <button className="text-button" onClick={() => onView("departments")}>Departments <ArrowUpRight size={15} /></button>
        </div>
        <div className="capacity-rows">
          {data.departments.map(({id,name,capacity}) => {
            const used = active.filter(patient => patient.department === name).length;
            return <div className="capacity-row" key={id}>
              <span>{name}</span><span className="mono">{used} / {capacity}</span>
              <progress aria-label={name} max={Math.max(1,capacity)} value={used} />
            </div>;
          })}
        </div>
      </section>
      <div className="handoff-notes">
        <button onClick={() => onView("pharmacy")}><PackageSearch /><span>Low stock<small>{lowStock.length ? lowStock.map(item => item.name).join(", ") : "No stock warnings"}</small></span><ArrowUpRight size={17}/></button>
        <button onClick={() => onView("audit")}><History /><span>Activity log<small>{data.audit.length} recent events</small></span><ArrowUpRight size={17} /></button>
        <button onClick={() => onView("queue")}><UsersRound /><span>Patient queue<small>{active.filter(patient=>["waiting","triage"].includes(patient.stage)).length} waiting for triage</small></span><ArrowUpRight size={17} /></button>
      </div>
    </div>
  </>;
}
