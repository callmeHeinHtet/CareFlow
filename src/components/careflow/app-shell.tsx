"use client";

import { CalendarDays, ChevronDown, FlaskConical, LayoutGrid, LogOut, Menu, Search, X } from "lucide-react";
import { signOut } from "next-auth/react";
import { useEffect, useRef } from "react";
import type { Role } from "../../lib/types";
import { Brand } from "../brand";
import { navItems, type ViewId } from "./constants";

type Props = {
  view: ViewId;
  setView: (view: ViewId) => void;
  role: Role;
  displayName: string;
  dateLabel: string;
  query: string;
  setQuery: (value: string) => void;
  queueCount: number;
  modalOpen: boolean;
  children: React.ReactNode;
};

const desks: ViewId[] = ["overview", "patients", "queue", "triage", "consultation", "pharmacy", "billing", "audit"];
const more = navItems.filter(item => !desks.includes(item.id)).map(item => item.id);

export function AppShell({ view, setView, role, displayName, dateLabel, query, setQuery, queueCount, modalOpen, children }: Props) {
  const drawer = useRef<HTMLDialogElement>(null);
  const other = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const screen = matchMedia("(min-width: 1081px)");
    const closeMenus = () => {
      drawer.current?.close();
      if (other.current) other.current.open = false;
    };
    const dismiss = (event: PointerEvent) => {
      if (other.current && !other.current.contains(event.target as Node)) other.current.open = false;
    };
    screen.addEventListener("change", closeMenus);
    document.addEventListener("pointerdown", dismiss);
    return () => {
      screen.removeEventListener("change", closeMenus);
      document.removeEventListener("pointerdown", dismiss);
    };
  }, []);

  const tab = (id: ViewId) => {
    const { icon: Icon, label } = navItems.find(item => item.id === id)!;
    return <button key={id} aria-current={view === id ? "page" : undefined} onClick={() => {
      drawer.current?.close();
      if (other.current) other.current.open = false;
      setView(id);
    }}>
      <Icon size={17} />{label}
      {id === "queue" && <span className="nav-count">{queueCount}</span>}
    </button>;
  };

  return <div className="app-shell" inert={modalOpen}>
    <header className="clinic-bar">
      <div className="utility-bar">
        <button className="menu-button" aria-label="Open navigation" onClick={() => {
          drawer.current?.showModal();
          drawer.current?.querySelector<HTMLButtonElement>('[aria-current="page"]')?.focus();
        }}><Menu size={22} /></button>
        <Brand />
        <span className="demo-label"><FlaskConical size={15} />Fictional records only</span>
        <label className="search">
          <Search size={18} /><span className="sr-only">Search patients</span>
          <input type="search" value={query} onChange={event => {
            setQuery(event.target.value);
            if (view !== "overview" && view !== "patients") setView("patients");
          }} placeholder="Search patients, queue or department" />
          <span className="search-short" aria-hidden="true">Search patients</span>
        </label>
        <span className="top-date"><CalendarDays size={16} />{dateLabel}</span>
        <span className="avatar" aria-hidden="true">{displayName.replace(/^Dr\. /, "").split(" ").map(part => part[0]).join("").slice(0,2)}</span>
        <div className="staff-identity"><strong>{displayName}</strong><small>{role}</small></div>
        <button className="logout" aria-label="Sign out" title="Sign out" onClick={() => void signOut({ callbackUrl: "/sign-in" })}><LogOut size={18} /></button>
      </div>
      <nav className="desk-tabs" aria-label="Workspaces">
        {desks.map(tab)}
        <details ref={other} onKeyDown={event => {
          if (event.key === "Escape") {
            event.currentTarget.open = false;
            event.currentTarget.querySelector("summary")?.focus();
          }
        }} onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
        }}>
          <summary className={more.includes(view) ? "selected" : ""}><LayoutGrid size={16} />More <ChevronDown size={14} /></summary>
          <div className="more-desks">{more.map(tab)}</div>
        </details>
      </nav>
    </header>
    <dialog ref={drawer} className="mobile-nav" aria-label="Choose a workspace" onClick={event => {
      if (event.target === drawer.current && event.clientX > event.currentTarget.offsetWidth) drawer.current?.close();
    }}>
      <div className="mobile-nav-head">
        <Brand />
        <button className="icon-button" aria-label="Close navigation" onClick={() => drawer.current?.close()}><X size={19} /></button>
      </div>
      <p>{displayName} · {role}</p>
      <nav aria-label="Workspaces">{desks.map(tab)}{more.map(tab)}</nav>
    </dialog>
    <main className="content">{children}</main>
  </div>;
}
