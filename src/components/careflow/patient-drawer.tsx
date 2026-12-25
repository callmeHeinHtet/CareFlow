"use client";

import { HeartPulse, Pencil, Stethoscope } from "lucide-react";
import type { Patient, Role } from "../../lib/types";
import { stageLabel } from "./constants";
import { PriorityBadge } from "./ui";
import { AllergyAlert, RecordDialog, Vitals } from "./workflow-dialogs";

type Props = {
  patient: Patient;
  onClose: () => void;
  onEdit: () => void;
  onTriage: () => void;
  onConsult: () => void;
  onView: (view: "pharmacy" | "billing") => void;
  can: (roles: Role[]) => boolean;
};

export function PatientDrawer({ patient, onClose, onEdit, onTriage, onConsult, onView, can }: Props) {
  const canTriage = can(["Nurse"]) && ["waiting", "triage"].includes(patient.stage);
  const canConsult = can(["Doctor"]) && patient.stage === "consultation";
  const showTriage = can(["Nurse", "Doctor"]) && (patient.vitals || patient.triageNotes);
  const showConsult = can(["Nurse", "Doctor", "Pharmacy"]) && (patient.findings || patient.diagnosis || patient.followUp || patient.labs.length);

  const subtitle = <>
    {patient.queueNumber && <><span className="queue-id">{patient.queueNumber}</span> · </>}
    {[patient.medicalRecordNumber, `${patient.age} years`, patient.sex, patient.department].filter(Boolean).join(" · ")}
  </>;
  return <RecordDialog drawer title={patient.name} subtitle={subtitle} onClose={onClose}>
    <div className="record-body">
      {patient.noVisits ? <p>No visits recorded.</p> : <div className="record-stage">
        <strong>{stageLabel[patient.stage]}</strong>
        <PriorityBadge priority={patient.priority} />
        <span>Arrived {patient.arrivedAt?.slice(0, 10)} {patient.arrival} UTC</span>
      </div>}
      <AllergyAlert patient={patient} />
      {!patient.noVisits && <section className="record-section">
        <h3>Reason for visit</h3><p>{patient.symptoms}</p>
      </section>}
      {showTriage && <section className="record-section">
        <h3>Triage</h3><Vitals patient={patient} />
        {patient.triageNotes && <p>{patient.triageNotes}</p>}
      </section>}
      {!!showConsult && <section className="record-section">
        <h3>Consultation</h3>
        {patient.findings && <p><strong>Findings</strong> {patient.findings}</p>}
        {patient.diagnosis && <p><strong>Diagnosis</strong> {patient.diagnosis}</p>}
        {patient.labs.length > 0 && <p><strong>Lab orders</strong> {patient.labs.join(", ")}</p>}
        {patient.followUp && <p><strong>Follow-up</strong> {patient.followUp}</p>}
      </section>}
      <section className="record-section">
        <h3>Patient details</h3>
        <dl className="patient-contact">
          {patient.dateOfBirth && <div><dt>Date of birth</dt><dd>{patient.dateOfBirth}</dd></div>}
          <div><dt>Phone</dt><dd>{patient.phone}</dd></div>
          <div><dt>Address</dt><dd>{patient.address}</dd></div>
          {!patient.allergies.length && <div><dt>Allergies</dt><dd>None recorded</dd></div>}
        </dl>
      </section>
    </div>
    <footer className="record-actions">
      {can(["Reception", "Nurse"]) && <button className="secondary-button" onClick={onEdit}><Pencil size={18} />Edit demographics</button>}
      {canTriage && <button className="primary-button" onClick={onTriage}><HeartPulse size={18} />Open triage</button>}
      {canConsult && <button className="primary-button" onClick={onConsult}><Stethoscope size={18} />Start consultation</button>}
      {patient.stage === "pharmacy" && can(["Pharmacy", "Doctor"]) && <button className="primary-button" onClick={() => { onClose(); onView("pharmacy"); }}>View pharmacy</button>}
      {patient.stage === "billing" && can(["Cashier", "Doctor", "Pharmacy"]) && <button className="primary-button" onClick={() => { onClose(); onView("billing"); }}>View billing</button>}
    </footer>
  </RecordDialog>;
}
