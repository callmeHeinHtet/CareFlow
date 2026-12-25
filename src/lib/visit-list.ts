import type { Patient, Priority } from "./types";

export const recentVisitLimit = 25;

const priorityRank: Record<Priority, number> = { critical: 0, urgent: 1, soon: 2, routine: 3 };

export function orderQueue(patients: Patient[]) {
  return [...patients].sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority] ||
    (a.arrivedAt && b.arrivedAt ? a.arrivedAt.localeCompare(b.arrivedAt) : a.arrival.localeCompare(b.arrival)));
}

export function highPriority(patient: Patient) {
  return patient.stage !== "discharged" && (patient.priority === "urgent" || patient.priority === "critical");
}
