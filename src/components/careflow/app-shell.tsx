"use client";

import { ArrowRight, ChevronDown, LayoutGrid, LogOut, Search, X } from "lucide-react";
import { signOut } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import type { Patient, Role } from "../../lib/types";
import { Brand } from "../brand";
import { navItems, stageLabel, type ViewId } from "./constants";

type Props = {
  view: ViewId;
  setView: (view: ViewId, keepSearch?: boolean) => void;
  role: Role;
  displayName: string;
  queueCount: number;
  patients: Patient[];
  query: string;
  setQuery: (value: string) => void;
  onSelect: (patient: Patient) => void;
  modalOpen: boolean;
  children: React.ReactNode;
};

const groups: { title: string; views: ViewId[] }[] = [
  { title: "Patient care", views: ["triage", "consultation", "pharmacy", "billing"] },
  { title: "Clinic", views: ["appointments", "departments", "services", "users"] },
  { title: "Reports & settings", views: ["analytics", "audit", "settings"] },
];

function PatientSearch({ patients, query, setQuery, onSelect, view, setView, modalOpen }:
  Pick<Props, "patients" | "query" | "setQuery" | "onSelect" | "view" | "setView" | "modalOpen">) {
  const input = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const showResults = focused && query.trim() && view !== "patients";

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

  function choose(patient: Patient) {
    setFocused(false);
    setQuery("");
    input.current?.focus();
    onSelect(patient);
  }

  function viewResults() {
    setFocused(false);
    setView("patients", true);
  }

  return <div className="patient-search" role="search"
    onFocus={() => setFocused(true)}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
    onKeyDown={event => {
      if (event.key === "Escape") {
        setQuery("");
        input.current?.focus();
      }
      if (!showResults) return;
      if (event.key === "Enter" && event.target === input.current && patients.length) {
        if (patients.length === 1) choose(patients[0]);
        else viewResults();
      }
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("input, .search-results button"));
        const next = items.indexOf(event.target as HTMLElement) + (event.key === "ArrowDown" ? 1 : -1);
        items[(next + items.length) % items.length].focus();
      }
    }}>
    <Search size={19} />
    <input ref={input} aria-label="Search patients" placeholder="Search patients" title="Find by name, phone, queue number or department"
      autoComplete="off" type="search" value={query} onChange={event => setQuery(event.target.value)} />
    {!query && <kbd aria-hidden="true">/</kbd>}
    {query && <button aria-label="Clear search" onClick={() => { setQuery(""); input.current?.focus(); }}><X size={18} /></button>}
    {showResults && <div className="search-results">
      <div aria-live="polite">{patients.length ? `${patients.length} matching ${patients.length === 1 ? "visit" : "visits"}` : "No matching patients"}</div>
      {patients.slice(0, 5).map(patient =>
        <button key={patient.visitId ?? patient.id} onClick={() => choose(patient)}>
          <span><strong>{patient.name}</strong><small>{patient.queueNumber} · {patient.department}</small></span>
          <span>{stageLabel[patient.stage]}</span>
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
