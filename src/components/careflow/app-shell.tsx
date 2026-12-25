"use client";

import { ArrowRight, ChevronDown, LayoutGrid, LogOut, Search, X } from "lucide-react";
import { signOut } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import { usePatientSearch } from "./patient-search";
import type { PatientRow, Role } from "../../lib/types";
import { Brand } from "../brand";
import { navItems, stageLabel, type ViewId } from "./constants";

type Props = {
  view: ViewId;
  setView: (view: ViewId, keepSearch?: boolean) => void;
  role: Role;
  displayName: string;
  queueCount: number;
  version: string;
  query: string;
  setQuery: (value: string) => void;
  onSelect: (patient: PatientRow) => void;
  modalOpen: boolean;
  children: React.ReactNode;
};

const groups: { title: string; views: ViewId[] }[] = [
  { title: "Patient care", views: ["triage", "consultation", "pharmacy", "billing"] },
  { title: "Clinic", views: ["appointments", "departments", "services", "users"] },
  { title: "Reports & settings", views: ["analytics", "audit", "settings"] },
];

function PatientSearch({ version, query, setQuery, onSelect, view, setView, modalOpen }:
  Pick<Props, "version" | "query" | "setQuery" | "onSelect" | "view" | "setView" | "modalOpen">) {
  const input = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const showResults = focused && !!query.trim() && view !== "patients";
  const submit = useRef("");
  const { results, failed, retry } = usePatientSearch(showResults ? { query, limit: 5, sort: "newest" } : null, version, page => {
    // Enter may arrive before the debounced database response.
    if (submit.current !== query || !showResults) return;
    submit.current = "";
    if (page.counts.all === 1) choose(page.items[0]);
    else if (page.counts.all) viewResults();
  });
  const patients = results?.items ?? [];
  const total = results?.counts.all ?? 0;

  useEffect(() => {
    const find = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.ctrlKey || event.altKey || event.metaKey || modalOpen ||
        document.querySelector("dialog[open]") || (event.target as Element)?.closest("input, select, textarea, [contenteditable]")) return;
      event.preventDefault();
      input.current?.focus();
      input.current?.select();
    };
    window.addEventListener("keydown", find);
    return () => window.removeEventListener("keydown", find);
  }, [modalOpen]);

  function choose(patient: PatientRow) {
    submit.current = "";
    input.current?.focus();
    setFocused(false);
    onSelect(patient);
  }

  function viewResults() {
    submit.current = "";
    input.current?.blur();
    setFocused(false);
    setView("patients", true);
  }

  function clearSearch() {
    submit.current = "";
    setQuery("");
    input.current?.focus();
  }

  return <div className="patient-search" role="search"
    onFocus={() => setFocused(true)}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) { submit.current = ""; setFocused(false); } }}
    onKeyDown={event => {
      if (event.key === "Escape") clearSearch();
      if (!showResults) return;
      if (event.key === "Enter" && event.target === input.current && !event.nativeEvent.isComposing) {
        event.preventDefault();
        if (!results) { submit.current = query; if (failed) retry(); }
        else if (total === 1) choose(patients[0]);
        else if (total) viewResults();
      }
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("input, .search-results button"));
        const next = items.indexOf(event.target as HTMLElement) + (event.key === "ArrowDown" ? 1 : -1);
        items[(next + items.length) % items.length].focus();
      }
    }}>
    <Search size={19} />
    <input ref={input} aria-label="Search patients" placeholder="Search patients" title="Find by name, record number, phone, queue number or department"
      autoComplete="off" type="search" maxLength={180} value={query} onChange={event => { submit.current = ""; setFocused(true); setQuery(event.target.value); }} />
    {!query && <kbd aria-hidden="true">/</kbd>}
    {query && <button aria-label="Clear search" onClick={clearSearch}><X size={18} /></button>}
    {showResults && <div className="search-results">
      <div aria-live="polite">{failed ? "Couldn’t search patient records." : !results ? "Searching all records…" :
        total ? `${total} matching ${total === 1 ? "record" : "records"}` : "No matching patients"}</div>
      {failed && <button onClick={retry}>Try again</button>}
      {patients.map(patient =>
        <button key={patient.visitId ?? patient.id} onClick={() => choose(patient)}>
          <span>
            <strong>{patient.name}</strong>
            <small>
              {patient.queueNumber && <><span className="queue-id">{patient.queueNumber}</span> · </>}
              {[patient.medicalRecordNumber, patient.department].filter(Boolean).join(" · ")}
            </small>
          </span>
          <span>{patient.noVisits ? "No visits" : stageLabel[patient.stage]}
            {patient.stage === "discharged" && <small>{patient.arrivedAt?.slice(0, 10)}</small>}
          </span>
        </button>
      )}
      {patients.length > 0 && <button className="all-results" onClick={viewResults}>
        View all results <ArrowRight size={16} />
      </button>}
    </div>}
  </div>;
}

export function AppShell(props: Props) {
  const { view, setView, role, displayName, queueCount, modalOpen, children } = props;
  const menu = useRef<HTMLDialogElement>(null);
  const primary: ViewId[] = ["overview", "patients", "queue"];
  const button = (id: ViewId) => {
    const { icon: Icon, label } = navItems.find(item => item.id === id)!;
    return <button key={id} aria-current={view === id ? "page" : undefined} onClick={() => {
      menu.current?.close();
      setView(id);
    }}>
      <Icon size={19} />{label}
      {id === "queue" && <span className="nav-count">{queueCount}</span>}
    </button>;
  };

  return <div className="app-shell" inert={modalOpen} aria-hidden={modalOpen || undefined}>
    <header className="clinic-bar">
      <div className="utility-bar">
        <button className="home-link" aria-label="CareFlow home" onClick={() => setView("overview")}><Brand /></button>
        <nav className="primary-nav" aria-label="Main navigation">
          {primary.map(button)}
          <button aria-haspopup="dialog" className={!primary.includes(view) ? "selected" : ""} onClick={() => menu.current?.showModal()}>
            <LayoutGrid size={19} />More<ChevronDown size={15} />
          </button>
        </nav>
        <PatientSearch {...props} />
        <span className="avatar" aria-hidden="true">{displayName.replace(/^Dr\. /, "").split(" ").map(part => part[0]).join("").slice(0,2)}</span>
        <div className="staff-identity"><strong>{displayName}</strong><small>{role} · Demo</small></div>
        <button className="logout" aria-label="Sign out" title="Sign out" onClick={() => void signOut({ callbackUrl: "/sign-in" })}><LogOut size={19} /></button>
      </div>
    </header>
    <dialog ref={menu} className="workspace-menu" aria-labelledby="workspace-title"
      onClick={event => { if (event.target === menu.current) menu.current.close(); }}>
      <div>
        <header>
          <h2 id="workspace-title">More workspaces</h2>
          <button className="icon-button" aria-label="Close navigation" onClick={() => menu.current?.close()}><X size={20} /></button>
        </header>
        <nav aria-label="Workspaces">
          {groups.map(group => <section key={group.title}><h3>{group.title}</h3>{group.views.map(button)}</section>)}
        </nav>
      </div>
    </dialog>
    <main className="content">{children}</main>
  </div>;
}
