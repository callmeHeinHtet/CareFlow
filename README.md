# CareFlow

CareFlow is a portfolio-grade hospital operations workstation. It demonstrates a secure staff journey and patient flow from registration through discharge across Reception, Nursing, Doctors, Pharmacy, Cashier, and Admin roles.

CareFlow uses fictional records only. It is not certified for clinical use and must never receive real patient data.

At sign-in, choose any of the six numbered stops to explore the clinic without a staff account. The model uses Three.js geometry and loads separately from the sign-in form. The same controls work as a directory when WebGL is unavailable. After sign-in, the overview lists active visits by priority and arrival time. Use the action beside a patient to open the next task for your role, or select the name to review the record.

Press `/` in any workspace to search all patient files and visits by name, medical record number, phone, queue number or department. Enter opens a single match or shows all matches in Patients. Patients lists one row per visit and includes files with no visits. Filters and sorting apply to the full result set, displayed 25 records at a time.

## Local setup

Requirements: Node.js 24+, npm, and Docker Desktop.

```powershell
npm install
Copy-Item .env.example .env.local
npm run services:start
npm run db:deploy
npm run db:seed
npm run dev
```

Before starting the app, replace these three placeholders in `.env.local` with independently generated values:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))" # AUTH_SECRET
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))" # MFA_ENCRYPTION_KEY
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))" # RECOVERY_CODE_PEPPER
```

Open:

- CareFlow: `http://localhost:3000`
- Local Mailpit inbox: `http://localhost:8025`

The first sign-in sends a single-use link to Mailpit, then requires TOTP authenticator enrollment. Recovery codes are displayed once. To stop PostgreSQL and Mailpit without deleting data, run `npm run services:stop`.

For a one-click local preview, point `DATABASE_URL` at a separate seeded `careflow_preview` database on `127.0.0.1`. Set `CAREFLOW_LOCAL_DEMO=1` and `AUTH_URL=http://localhost:3101` for `npm run dev -- --hostname 127.0.0.1 --port 3101`. Choose **Continue as admin** at `http://localhost:3101/sign-in`. This development-only session leaves MFA enrollment unchanged. Restart without the flag to restore email sign-in.

## Fictional staff invitations

The seed creates one invite per role:

| Role | Email |
| --- | --- |
| Reception | `reception@careflow.test` |
| Nurse | `nurse@careflow.test` |
| Doctor | `doctor@careflow.test` |
| Pharmacy | `pharmacy@careflow.test` |
| Cashier | `cashier@careflow.test` |
| Admin | `admin@careflow.test` |

There are no passwords and no public sign-up. Unknown, suspended, deactivated, or ended-employment addresses receive the same generic browser response but no email or usable token.

## Implemented backend foundation

- PostgreSQL 16 schema and reproducible Prisma migrations for patients, visits, clinical records, inventory, billing, audits, staff identities, sessions, and MFA.
- Deterministic fictional seed with six departments, eight patients, operational records, and six staff invitations.
- Auth.js invite-only email authentication over provider-neutral SMTP.
- Revocable database sessions with absolute expiry, 30-minute idle expiry, and bounded activity refresh.
- Required TOTP MFA with AES-256-GCM encrypted secrets, replay protection, and hashed one-time recovery codes.
- Central capability matrix for all six roles; operational routes enforce authentication, MFA, and role permissions on the server.
- Protected `/api/dashboard` and `/api/patients` reads plus public dependency-aware `/api/health`.
- Responsive sign-in, MFA enrollment, recovery, and verification interfaces.

The operational workstation now loads its patient, visit, inventory, billing, and audit snapshot from PostgreSQL. Triage, consultation, dispensing, and payment mutations use authenticated transactional APIs and refresh authoritative server state; browser storage is not an operational datastore.

## Architecture and security boundary

`prisma/schema.prisma` defines the canonical PostgreSQL model, `prisma/migrations` contains the migration history, and `prisma/seed.ts` owns fictional seed data. `src/server/auth` owns invite policy, database-session validation, MFA, and permissions. `src/proxy.ts` performs only an optimistic cookie redirect; every protected route repeats authoritative database-backed authorization.

MFA and authentication secrets exist only in environment variables. Sensitive responses use `Cache-Control: no-store`. CareFlow does not log magic-link tokens, MFA secrets, recovery codes, or patient payloads. Production must use a managed PostgreSQL database, HTTPS, a real SMTP provider, independently generated secrets, and migration credentials appropriate to the selected host.

## Integration-test database

Create the isolated test database once after starting services:

```powershell
docker compose exec -T postgres createdb -U careflow careflow_test
Copy-Item .env.test.example .env.test
npm run db:test:deploy
npm run test:integration
```

The integration helper refuses to run unless the database name is exactly `careflow_test`.

## Verification

```powershell
npm test
npm run test:integration
npm run lint
npm run build
npm audit
```
