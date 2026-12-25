import type { PrismaClient, StaffRole } from "../../generated/prisma/client";
import { patientFromVisit } from "../../lib/visit-patient";
import { recentVisitLimit } from "../../lib/visit-list";
import type { DemoState, Role } from "../../lib/types";
import { decimalToNumber } from "../serializers/patient";
import { listAuditEvents } from "./audit-repository";
import { listVisits } from "./visit-repository";

const roleLabel: Record<StaffRole, Role> = {
  RECEPTION: "Reception",
  NURSE: "Nurse",
  DOCTOR: "Doctor",
  PHARMACY: "Pharmacy",
  CASHIER: "Cashier",
  ADMIN: "Admin",
};

export async function getWorkspaceSnapshot(
  db: PrismaClient,
  actor: { actorUserId: string; role: StaffRole },
): Promise<DemoState> {
  const [visits, medications, services, departments, staff, audit] = await Promise.all([
    listVisits(db, { limit: recentVisitLimit }),
    db.medication.findMany({
      where: { active: true },
      include: { lots: { orderBy: { expiresAt: "asc" } } },
      orderBy: { name: "asc" },
    }),
    db.clinicalService.findMany({ where: { active: true }, include: { department: true }, orderBy: [{ type: "asc" }, { name: "asc" }] }),
    db.department.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    db.staffProfile.findMany({ include: { department: true }, orderBy: { displayName: "asc" } }),
    listAuditEvents(db, { ...actor, limit: 50 }),
  ]);

  return {
    generatedAt: new Date().toISOString(),
    patients: visits.items.map(patientFromVisit),
    inventory: medications.map((medication) => ({
      id: medication.id,
      name: `${medication.name} ${medication.strength}`,
      form: medication.form,
      stock: medication.lots.reduce((sum, lot) => sum + lot.quantityOnHand, 0),
      reorderAt: medication.reorderAt,
      expiry: medication.lots[0]?.expiresAt.toISOString().slice(0, 10) ?? "—",
      unitPrice: decimalToNumber(medication.unitPrice),
    })),
    labServices: services.filter((service) => service.type === "LAB").map((service) => ({ id: service.id, name: service.name })),
    services: services.map((service) => ({ id: service.id, code: service.code, name: service.name, type: service.type, unitPrice: decimalToNumber(service.unitPrice), departmentId: service.departmentId, department: service.department?.name ?? null })),
    departments: departments.map((department) => ({ id: department.id, code: department.code, name: department.name, capacity: department.capacity, active: department.active })),
    staff: staff.map((member) => ({ id: member.id, employeeNumber: member.employeeNumber, displayName: member.displayName, role: roleLabel[member.role], status: member.employmentStatus, department: member.department?.name ?? null })),
    audit: audit.items.map((event) => ({
      id: event.id,
      actor: event.actorName,
      role: roleLabel[event.role as StaffRole] ?? "Admin",
      action: event.action,
      patientId: event.entityType === "Patient" || event.entityType === "Visit" ? event.entityId : null,
      timestamp: event.createdAt,
      details: `${event.entityType} · ${event.entityId}`,
    })),
  };
}
