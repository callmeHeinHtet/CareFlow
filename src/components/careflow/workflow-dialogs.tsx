"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, X } from "lucide-react";
import type { DemoState, Patient, Priority } from "../../lib/types";
import { priorityLabel } from "./constants";

type DialogProps = {
  title: string;
  subtitle: ReactNode;
  children: ReactNode;
  busy?: boolean;
  error?: { message: string; dismiss: () => void };
  onClose: () => void;
};

export type FormProps = Pick<DialogProps, "busy" | "error" | "onClose">;

export function RecordDialog({ title, subtitle, busy, error, onClose, children, drawer }: DialogProps & { drawer?: boolean }) {
  const panel = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    // Keep the original opener through drawer → edit form → drawer transitions.
    const active = document.activeElement;
    if (active instanceof HTMLElement && active.closest(".app-shell")) active.dataset.recordTrigger = "";
    panel.current?.focus({ preventScroll: true });
    return () => queueMicrotask(() => {
      if (document.getElementById("record-title")) return;
      const trigger = document.querySelector<HTMLElement>("[data-record-trigger]");
      if (trigger) {
        delete trigger.dataset.recordTrigger;
        trigger.focus({ preventScroll: true });
      }
    });
  }, []);

  return <div className={drawer ? "overlay" : "modal-overlay"} onClick={event => {
    if (drawer && event.target === event.currentTarget) onClose();
  }}>
    <section className={drawer ? "detail-drawer" : "modal"} ref={panel} tabIndex={-1} role="dialog"
      aria-modal="true" aria-labelledby="record-title" aria-describedby="record-subtitle" aria-busy={busy} onKeyDown={event => {
        if (event.key === "Escape" && !busy) onClose();
        if (event.key !== "Tab") return;
        const controls = event.currentTarget.querySelectorAll<HTMLElement>("button:enabled, input:enabled, select:enabled, textarea:enabled");
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (!first) { event.preventDefault(); return; }
        if (event.shiftKey && (event.target === first || event.target === event.currentTarget)) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && event.target === last) {
          event.preventDefault();
          first.focus();
        }
      }}>
      <header className="record-header">
        <div><h2 id="record-title">{title}</h2><p id="record-subtitle">{subtitle}</p></div>
        <button className="icon-button" onClick={onClose} disabled={busy} aria-label={drawer ? "Close patient details" : "Close dialog"}><X size={18} /></button>
      </header>
      {!drawer && <div className="record-error">
        <span role="status">{error?.message}</span>
        {error && <button type="button" className="text-button" aria-label="Dismiss message" onClick={() => {
          panel.current?.focus({ preventScroll: true });
          error.dismiss();
        }}>Dismiss</button>}
      </div>}
      {children}
    </section>
  </div>;
}

export function RecordForm({ action, onSave, children, ...props }: DialogProps & {
  action: string;
  onSave: (fields: FormData) => void;
}) {
  return <RecordDialog {...props}>
    <form className="record-form" autoComplete="off" onSubmit={event => {
      event.preventDefault();
      if (props.busy) return;
      event.currentTarget.closest<HTMLElement>('[role="dialog"]')?.focus({ preventScroll: true });
      onSave(new FormData(event.currentTarget));
    }} onInput={event => {
      const field = event.target;
      if ((field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) && field.required) {
        field.setCustomValidity(field.value && !field.value.trim() ? "Enter a value." : "");
      }
    }}>
      <fieldset className="record-body" disabled={props.busy}>{children}</fieldset>
      <footer className="record-actions">
        <button type="button" className="secondary-button" onClick={props.onClose} disabled={props.busy}>Cancel</button>
        <button type="submit" className="primary-button" disabled={props.busy}>{props.busy ? "Saving…" : action}</button>
      </footer>
    </form>
  </RecordDialog>;
}

export function textValue(fields: FormData, key: string) {
  return String(fields.get(key) ?? "").trim();
}

export function PriorityField({ initial = "routine", label = "Priority" }: { initial?: Priority; label?: string }) {
  return <label className="field">{label}
    <select name="priority" required defaultValue={initial}>
      {Object.entries(priorityLabel).reverse().map(([value, name]) => <option key={value} value={value}>{name}</option>)}
    </select>
  </label>;
}

export function AllergyAlert({ patient }: { patient: Patient }) {
  if (!patient.allergies.length) return null;
  return <div className="allergy-banner"><AlertTriangle size={18} /><div><strong>Allergies</strong> {patient.allergies.join(", ")}</div></div>;
}

export function Vitals({ patient: { vitals } }: { patient: Patient }) {
  if (!vitals) return null;
  return <dl className="visit-vitals">
    <div><dt>Temperature</dt><dd><span className="mono">{vitals.temperature}</span> °C</dd></div>
    <div><dt>Blood pressure</dt><dd className="mono">{vitals.bloodPressure}</dd></div>
    <div><dt>Heart rate</dt><dd><span className="mono">{vitals.heartRate}</span> bpm</dd></div>
    <div><dt>SpO₂</dt><dd><span className="mono">{vitals.spo2}</span>%</dd></div>
  </dl>;
}

function VisitSubtitle({ patient }: { patient: Patient }) {
  return <><strong>{patient.name}</strong> · <span className="queue-id">{patient.queueNumber}</span> · {patient.department}</>;
}

type VisitProps = FormProps & { patient: Patient };
type TriageInput = {
  temperature: string; bloodPressure: string; heartRate: string; spo2: string;
  symptoms: string; notes: string; priority: Priority;
};

export function TriageDialog({ patient, onSave, ...props }: VisitProps & { onSave: (data: TriageInput) => void }) {
  return <RecordForm {...props} title="Record triage" action="Save triage" subtitle={<VisitSubtitle patient={patient} />}
    onSave={fields => onSave({
      temperature: textValue(fields, "temperature"), bloodPressure: textValue(fields, "bloodPressure"),
      heartRate: textValue(fields, "heartRate"), spo2: textValue(fields, "spo2"),
      symptoms: textValue(fields, "symptoms"), notes: textValue(fields, "notes"), priority: textValue(fields, "priority") as Priority,
    })}>
    <AllergyAlert patient={patient} />
    <div className="form-grid form-vitals" role="group" aria-label="Vital signs">
      <label className="field">Temperature (°C)<input name="temperature" type="number" step="any" min="30" max="45" inputMode="decimal" required /></label>
      <label className="field">Blood pressure<input name="bloodPressure" pattern="[0-9]{2,3}/[0-9]{2,3}" maxLength={7} placeholder="120/80" title="Enter two numbers separated by a slash" required /></label>
      <label className="field">Heart rate (bpm)<input name="heartRate" type="number" min="20" max="250" inputMode="numeric" required /></label>
      <label className="field">SpO2 (%)<input name="spo2" type="number" min="50" max="100" inputMode="numeric" required /></label>
    </div>
    <label className="field">Symptoms<textarea name="symptoms" rows={2} maxLength={500} defaultValue={patient.symptoms} required /></label>
    <label className="field">Nursing notes (optional)<textarea name="notes" rows={2} maxLength={1000} /></label>
    <PriorityField initial={patient.priority} />
  </RecordForm>;
}

type ConsultationInput = {
  findings: string;
  diagnosis: string;
  prescriptions: { medicationId: string; quantity: number; directions: string }[];
  labServiceIds: string[];
  followUp: string | null;
};

export function ConsultationDialog({ patient, data, onSave, ...props }: VisitProps & {
  data: DemoState; onSave: (data: ConsultationInput) => void;
}) {
  const [medicine, setMedicine] = useState("");
  return <RecordForm {...props} title="Complete consultation" action="Complete consultation" subtitle={<VisitSubtitle patient={patient} />}
    onSave={fields => onSave({
      findings: textValue(fields, "findings"), diagnosis: textValue(fields, "diagnosis"),
      prescriptions: medicine ? [{ medicationId: medicine, quantity: Number(fields.get("quantity")), directions: textValue(fields, "directions") }] : [],
      labServiceIds: fields.getAll("labs").map(String), followUp: textValue(fields, "followUp") || null,
    })}>
    <AllergyAlert patient={patient} />
    <div className="consult-context">
      <p><strong>Symptoms</strong> {patient.symptoms}</p>
      {patient.triageNotes && <p><strong>Nursing notes</strong> {patient.triageNotes}</p>}
      <Vitals patient={patient} />
    </div>
    <label className="field">Findings<textarea name="findings" rows={2} required maxLength={2000} /></label>
    <label className="field">Diagnosis<textarea name="diagnosis" rows={2} required maxLength={1000} /></label>
    <div className="field">
      <label htmlFor="consult-medicine">Medicine</label>
      <select id="consult-medicine" value={medicine} onChange={event => setMedicine(event.target.value)}>
        <option value="">No medication</option>
        {data.inventory.map(item => <option key={item.id} value={item.id}>{item.name} · {item.stock} available</option>)}
      </select>
    </div>
    {medicine && <div key={medicine} className="form-grid prescription-fields">
      <label className="field">Quantity<input name="quantity" type="number" inputMode="numeric" min="1" max="1000" required /></label>
      <label className="field">Directions<input name="directions" maxLength={500} required /></label>
    </div>}
    {data.labServices.length > 0 && <fieldset className="check-options">
      <legend>Request labs (optional)</legend>
      {data.labServices.map(lab => <label key={lab.id}><input type="checkbox" name="labs" value={lab.id} />{lab.name}</label>)}
    </fieldset>}
    <label className="field">Follow-up (optional)<input name="followUp" maxLength={500} /></label>
  </RecordForm>;
}
