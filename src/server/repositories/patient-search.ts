import { Prisma, type PrismaClient } from "../../generated/prisma/client";
import type { PatientFilter, PatientResults, PatientSort } from "../../lib/types";

type SearchInput = {
  query: string;
  filter: PatientFilter;
  sort: PatientSort;
  offset: number;
  limit: number;
};

const filters = {
  all: Prisma.sql`TRUE`,
  active: Prisma.sql`stage <> 'discharged'`,
  priority: Prisma.sql`stage <> 'discharged' AND priority IN ('urgent', 'critical')`,
  discharged: Prisma.sql`stage = 'discharged'`,
};

// One row per matching visit, or one demographics row for patients with no visits.
// Count before paging so switching tabs never filters just the current page.
export async function searchPatientRecords(db: PrismaClient, input: SearchInput): Promise<PatientResults> {
  const term = input.query.toLowerCase().replace(/[\s()+.\-]/g, "");
  const match = input.query ? Prisma.sql`AND (
    strpos(regexp_replace(lower(p."firstName" || p."lastName"), '[[:space:]()+.-]', '', 'g'), ${term}) > 0
    OR strpos(regexp_replace(lower(p."medicalRecordNumber"), '[[:space:]()+.-]', '', 'g'), ${term}) > 0
    OR strpos(regexp_replace(p.phone, '[[:space:]()+.-]', '', 'g'), ${term}) > 0
    OR strpos(regexp_replace(lower(v."queueToken"), '[[:space:]()+.-]', '', 'g'), ${term}) > 0
    OR strpos(regexp_replace(lower(d.name), '[[:space:]()+.-]', '', 'g'), ${term}) > 0
  ) AND ${term} <> ''` : Prisma.empty;
  const order = input.sort === "newest"
    ? Prisma.sql`"arrivedAt" DESC NULLS LAST, id, "visitId"`
    : Prisma.sql`lower(name), id, "arrivedAt" DESC NULLS LAST, "visitId"`;

  const [result] = await db.$queryRaw<PatientResults[]>(Prisma.sql`
    WITH matches AS (
      SELECT p.id, p."medicalRecordNumber", concat_ws(' ', p."firstName", p."lastName") AS name,
        extract(year FROM age(CURRENT_DATE, p."dateOfBirth"))::int AS age, p.sex, p.phone,
        v.id AS "visitId", v.id IS NULL AS "noVisits", v."queueToken" AS "queueNumber",
        d.name AS department, lower(v.stage::text) AS stage, lower(v.priority::text) AS priority,
        v."arrivedAt", to_char(v."arrivedAt", 'HH24:MI') AS arrival
      FROM "Patient" p
      LEFT JOIN "Visit" v ON v."patientId" = p.id
      LEFT JOIN "Department" d ON d.id = v."departmentId"
      WHERE p."deletedAt" IS NULL ${match}
    ), page AS (
      SELECT * FROM matches WHERE ${filters[input.filter]}
      ORDER BY ${order} LIMIT ${input.limit} OFFSET ${input.offset}
    )
    SELECT json_build_object(
      'all', count(*),
      'active', count(*) FILTER (WHERE ${filters.active}),
      'priority', count(*) FILTER (WHERE ${filters.priority}),
      'discharged', count(*) FILTER (WHERE ${filters.discharged})
    ) AS counts,
    (SELECT coalesce(json_agg(page ORDER BY ${order}), '[]') FROM page) AS items
    FROM matches
  `);
  return result;
}
