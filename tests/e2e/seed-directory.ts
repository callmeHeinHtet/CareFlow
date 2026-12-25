import { createTestDb } from "../../src/server/db/reset-test-db";

async function seedDirectory() {
  const db = createTestDb();
  const email = "directory@careflow.test";
  try {
    await db.user.create({ data: {
      email, staffProfile: { create: { employeeNumber: "QA-SEARCH", displayName: "Directory Test", role: "ADMIN" } },
    } });
    const department = await db.department.findUniqueOrThrow({ where: { code: "GEN" } });
    await db.patient.create({ data: {
      firstName: "No", lastName: "Visits", medicalRecordNumber: "MRN-EMPTY",
      phone: "09 987 123 457", address: "Demo lane", dateOfBirth: new Date("1990-01-01"), sex: "F",
    } });
    const patient = await db.patient.create({ data: {
      firstName: "Archived", lastName: "Example", medicalRecordNumber: "MRN-ARCHIVE",
      phone: "09 987 123 456", address: "Demo lane", dateOfBirth: new Date("1990-01-01"), sex: "F",
    } });
    await db.visit.createMany({ data: Array.from({ length: 30 }, (_, index) => ({
      patientId: patient.id, departmentId: department.id, queueToken: `PAST-${100 + index}`,
      symptoms: `Historical visit ${index}`, stage: "DISCHARGED" as const,
      arrivedAt: new Date(Date.UTC(2025, 0, index + 1, 8)), dischargedAt: new Date(Date.UTC(2025, 0, index + 1, 9)),
    })) });
  } finally {
    await db.$disconnect();
  }
}

void seedDirectory();
