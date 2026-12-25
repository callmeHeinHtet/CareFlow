import type { VisitDetail } from "../server/repositories/visit-repository";
import type { PatientDetail } from "../server/repositories/patient-repository";
import type { Patient, Priority, Stage } from "./types";

function ageAt(dateOfBirth: string, now = new Date()): number {
  const birth = new Date(dateOfBirth);
  let age = now.getUTCFullYear() - birth.getUTCFullYear();
  const beforeBirthday =
    now.getUTCMonth() < birth.getUTCMonth() ||
    (now.getUTCMonth() === birth.getUTCMonth() && now.getUTCDate() < birth.getUTCDate());
  if (beforeBirthday) age -= 1;
  return age;
}

// A patient file can predate the first visit. Keep it out of clinical workflows.
export function patientWithoutVisit(record: PatientDetail): Patient {
  return {
    id: record.id,
    medicalRecordNumber: record.medicalRecordNumber,
    patientVersion: record.version,
    name: record.name, firstName: record.firstName, lastName: record.lastName,
    age: ageAt(record.dateOfBirth), dateOfBirth: record.dateOfBirth.slice(0, 10),
    sex: record.sex, phone: record.phone, address: record.address, allergies: record.allergies,
    noVisits: true, queueNumber: "", department: "", arrival: "", symptoms: "",
    stage: "registration", priority: "routine", prescriptions: [], labs: [],
    billing: { consultation: 0, medication: 0, labs: 0, status: "unpaid" },
  };
}

export function patientFromVisit(visit: VisitDetail): Patient {
  const lines = visit.invoice?.lines ?? [];
  const lineTotal = (type: "CONSULTATION" | "LAB" | "MEDICATION") =>
    lines.filter((line) => line.type === type).reduce((sum, line) => sum + line.total, 0);
  return {
    id: visit.patient.id,
    medicalRecordNumber: visit.patient.medicalRecordNumber,
    patientVersion: visit.patient.version,
    visitId: visit.id,
    visitVersion: visit.version,
    invoiceVersion: visit.invoice?.version,
    queueNumber: visit.queueToken,
    name: visit.patient.name,
    firstName: visit.patient.firstName,
    lastName: visit.patient.lastName,
    dateOfBirth: visit.patient.dateOfBirth.slice(0, 10),
    age: ageAt(visit.patient.dateOfBirth),
    sex: visit.patient.sex,
    phone: visit.patient.phone,
    address: visit.patient.address,
    allergies: visit.patient.allergies,
    department: visit.department.name,
    departmentId: visit.department.id,
    stage: visit.stage.toLowerCase() as Stage,
    priority: visit.priority.toLowerCase() as Priority,
    arrivedAt: visit.arrivedAt,
    arrival: visit.arrivedAt.slice(11, 16),
    symptoms: visit.symptoms,
    vitals: visit.triage
      ? {
          temperature: String(visit.triage.temperature),
          bloodPressure: visit.triage.bloodPressure,
          heartRate: String(visit.triage.heartRate),
          spo2: String(visit.triage.oxygenSat),
        }
      : undefined,
    triageNotes: visit.triage?.notes,
    findings: visit.consultation?.findings,
    diagnosis: visit.consultation?.diagnosis,
    followUp: visit.consultation?.followUp ?? undefined,
    prescriptions: visit.prescriptions.map((prescription) => ({
      id: prescription.id,
      medicineId: prescription.medicationId,
      quantity: prescription.quantity,
      directions: prescription.directions,
      status: prescription.status.toLowerCase() as "ordered" | "dispensed",
    })),
    labs: visit.labOrders.map((order) => order.name),
    billing: {
      consultation: lineTotal("CONSULTATION"),
      labs: lineTotal("LAB"),
      medication: lineTotal("MEDICATION"),
      status: visit.invoice?.status === "PAID" ? "paid" : "unpaid",
    },
  };
}
