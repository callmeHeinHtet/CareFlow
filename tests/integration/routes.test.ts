import { NextRequest } from "next/server";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { seedCareFlow } from "../../prisma/seed";
import { GET as getDashboard } from "../../src/app/api/dashboard/route";
import { GET as getPatients, parsePatientQuery } from "../../src/app/api/patients/route";
import { POST as search } from "../../src/app/api/patients/search/route";
import { AccountStatus } from "../../src/generated/prisma/client";
import { disconnectDb } from "../../src/server/db/client";
import { createTestDb, resetTestDb } from "../../src/server/db/reset-test-db";

const db = createTestDb();
const sessionToken = "route-test-session-token";

beforeEach(async () => {
  await resetTestDb(db);
  await seedCareFlow(db);
  const admin = await db.user.update({
    where: { email: "admin@careflow.test" },
    data: { status: AccountStatus.ACTIVE, mfaEnrolledAt: new Date() },
  });
  await db.session.create({
    data: {
      sessionToken,
      userId: admin.id,
      expires: new Date(Date.now() + 60 * 60 * 1000),
      absoluteExpiresAt: new Date(Date.now() + 60 * 60 * 1000),
      mfaVerifiedAt: new Date(),
    },
  });
});

afterAll(async () => {
  await db.$disconnect();
  await disconnectDb();
});

describe("database-backed read routes", () => {
  function records(input: object, origin = "http://localhost", token = sessionToken) {
    return search(new NextRequest("http://localhost/api/patients/search", {
      method: "POST",
      headers: { "content-type": "application/json", origin, cookie: `authjs.session-token=${token}` },
      body: JSON.stringify(input),
    }));
  }

  it("protects record searches and rejects excessive pages", async () => {
    expect((await records({}, "http://localhost", "")).status).toBe(401);
    expect((await records({}, "https://example.org")).status).toBe(403);
    expect((await records({ limit: 26 })).status).toBe(400);
    expect((await records({ offset: -1 })).status).toBe(400);
  });

  it("normalizes names, MRNs, phone numbers, queue tokens and departments before paging", async () => {
    for (const query of ["may THIRI aung", "MRN1001", "09-420-555-010", "opd018", "generalmedicine"]) {
      const response = await records({ query, filter: "priority" });
      expect(response.status).toBe(200);
      expect(response.headers.get("cache-control")).toBe("no-store");
      const { data } = await response.json();
      expect(data.items).toHaveLength(1);
      expect(data.items[0]).toMatchObject({ name: "May Thiri Aung", queueNumber: "OPD-018" });
      expect(data.items[0]).not.toHaveProperty("symptoms");
    }
    const { data } = await (await records({ limit: 2, offset: 6 })).json();
    expect(data.items).toHaveLength(2);
    expect(data.counts).toEqual({ all: 8, active: 6, priority: 1, discharged: 2 });
    expect((await (await records({ query: "%" })).json()).data.items).toHaveLength(0);
  });

  it("includes patients without a visit, excludes deleted patients, and preserves empty filter counts", async () => {
    const patient = await db.patient.create({ data: {
      firstName: "New", lastName: "Arrival", medicalRecordNumber: "MRN-NEW", sex: "M",
      phone: "12345", address: "Test street", dateOfBirth: new Date("2000-05-05"),
    } });
    const query = "New Arrival";
    const { data } = await (await records({ query })).json();
    expect(data.items).toMatchObject([{ id: patient.id, noVisits: true }]);
    const active = await (await records({ query, filter: "active" })).json();
    expect(active.data.items).toHaveLength(0);
    expect(active.data.counts.all).toBe(1);
    await db.patient.update({ where: { id: patient.id }, data: { deletedAt: new Date() } });
    expect((await (await records({ query })).json()).data.items).toHaveLength(0);
  });
  function authenticatedRequest(path: string) {
    return new NextRequest(`http://localhost${path}`, {
      headers: { cookie: `authjs.session-token=${sessionToken}` },
    });
  }

  it("rejects unauthenticated operational reads", async () => {
    const [dashboard, patients] = await Promise.all([
      getDashboard(new NextRequest("http://localhost/api/dashboard")),
      getPatients(new NextRequest("http://localhost/api/patients")),
    ]);

    expect(dashboard.status).toBe(401);
    expect(patients.status).toBe(401);
  });

  it("returns a no-store dashboard envelope", async () => {
    const response = await getDashboard(authenticatedRequest("/api/dashboard"));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(body.data.metrics).toMatchObject({ totalPatients: 8, waitingNow: 3 });
  });

  it("supports patient search and bounded pagination", async () => {
    const response = await getPatients(
      authenticatedRequest("/api/patients?query=May&limit=3"),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(body.data.items).toHaveLength(1);
    expect(body.data.items[0].name).toBe("May Thiri Aung");
    expect(parsePatientQuery(new URLSearchParams("limit=1000")).limit).toBe(25);
  });

  it("returns a stable validation error for malformed cursors", async () => {
    const response = await getPatients(
      authenticatedRequest("/api/patients?cursor=not-a-uuid"),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: { code: "VALIDATION_FAILED", message: "Invalid patient query" },
    });
  });

  it("sanitizes unexpected database failures", async () => {
    const original = process.env.DATABASE_URL;
    await disconnectDb();
    process.env.DATABASE_URL = "postgresql://careflow:secret@127.0.0.1:1/careflow_test";

    try {
      const response = await getDashboard(authenticatedRequest("/api/dashboard"));
      const body = await response.json();

      expect(response.status).toBe(500);
      expect(body).toEqual({
        error: { code: "INTERNAL_ERROR", message: "The request could not be completed" },
      });
      expect(JSON.stringify(body)).not.toContain("secret");
      expect(response.headers.get("x-correlation-id")).toMatch(/^[0-9a-f-]{36}$/);
    } finally {
      await disconnectDb();
      process.env.DATABASE_URL = original;
    }
  });
});
