"use client";

import type { DepartmentOption, Patient, Priority } from "../../lib/types";
import { PriorityField, RecordForm, textValue, type FormProps } from "./workflow-dialogs";

type DemographicsInput = {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  sex: Patient["sex"];
  phone: string;
  address: string;
  allergies: { substance: string }[];
};

type RegistrationInput = DemographicsInput & {
  departmentId: string;
  symptoms: string;
  priority: Uppercase<Priority>;
};

function demographics(fields: FormData): DemographicsInput {
  const allergies = new Map<string, string>();
  for (const item of textValue(fields, "allergies").split(",")) {
    const name = item.trim();
    if (name) allergies.set(name.toLowerCase(), name);
  }
  return {
    firstName: textValue(fields, "firstName"), lastName: textValue(fields, "lastName"),
    dateOfBirth: textValue(fields, "dateOfBirth"), sex: textValue(fields, "sex") as Patient["sex"],
    phone: textValue(fields, "phone"), address: textValue(fields, "address"),
    allergies: Array.from(allergies.values(), substance => ({ substance })),
  };
}

function PatientFields({ patient }: { patient?: Patient }) {
  const [first, ...last] = patient?.name.split(" ") ?? [];
  return <>
    <div className="form-grid">
      <label className="field">First name<input name="firstName" maxLength={80} defaultValue={patient?.firstName ?? first} required /></label>
      <label className="field">Last name<input name="lastName" maxLength={80} defaultValue={patient?.lastName ?? last.join(" ")} required /></label>
      <label className="field">Date of birth<input type="date" name="dateOfBirth" min="1900-01-01" max={new Date().toISOString().slice(0, 10)} defaultValue={patient?.dateOfBirth} required /></label>
      <label className="field">Sex
        <select name="sex" defaultValue={patient?.sex} required>
          <option value="F">Female</option><option value="M">Male</option><option value="OTHER">Other</option>
        </select>
      </label>
      <label className="field">Phone<input type="tel" name="phone" minLength={5} maxLength={30} defaultValue={patient?.phone} required /></label>
      <label className="field">Address<input name="address" maxLength={300} defaultValue={patient?.address} required /></label>
    </div>
    <label className="field">Allergies (optional)
      <input name="allergies" defaultValue={patient?.allergies.join(", ")} placeholder="Separate allergies with commas" onInput={event => {
        const items = event.currentTarget.value.split(",").map(item => item.trim()).filter(Boolean);
        event.currentTarget.setCustomValidity(items.length > 20 ? "Enter up to 20 allergies." :
          items.some(item => item.length > 100) ? "Use up to 100 characters per allergy." : "");
      }} />
    </label>
  </>;
}

export function PatientRegistrationDialog({ departments, onSave, ...props }: FormProps & {
  departments: DepartmentOption[]; onSave: (input: RegistrationInput) => void;
}) {
  return <RecordForm {...props} title="Register patient" subtitle="Use fictional details only. Registration adds a visit to the queue."
    action="Register patient" onSave={fields => onSave({
      ...demographics(fields), departmentId: textValue(fields, "departmentId"), symptoms: textValue(fields, "symptoms"),
      priority: textValue(fields, "priority").toUpperCase() as Uppercase<Priority>,
    })}>
    <PatientFields />
    <h3 className="visit-heading">Visit details</h3>
    <div className="form-grid">
      <label className="field">Department
        <select name="departmentId" required>
          {departments.map(dept => <option key={dept.id} value={dept.id}>{dept.name}</option>)}
        </select>
      </label>
      <PriorityField label="Initial priority" />
    </div>
    <label className="field">Reason for visit<textarea name="symptoms" maxLength={500} rows={2} required /></label>
  </RecordForm>;
}

export function PatientEditDialog({ patient, onSave, ...props }: FormProps & {
  patient: Patient; onSave: (input: DemographicsInput) => void;
}) {
  const identifier = patient.queueNumber || patient.medicalRecordNumber;
  const subtitle = <><strong>{patient.name}</strong>{identifier && <> · <span className="queue-id">{identifier}</span></>}</>;
  return <RecordForm {...props} title="Edit demographics" subtitle={subtitle}
    action="Save changes" onSave={fields => onSave(demographics(fields))}>
    <PatientFields patient={patient} />
  </RecordForm>;
}
