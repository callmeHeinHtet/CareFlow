# CareFlow

A hospital operations demo built with **Next.js, TypeScript, PostgreSQL and Prisma**. Six staff roles share one visit record from registration to discharge. If two cashiers try to settle the same invoice, only one payment can go through.

[Run locally](#run-locally) · [Follow a payment](#follow-a-payment) · [Browser walkthrough](tests/e2e/auth.spec.ts) · [CI runs](https://github.com/callmeHeinHtet/CareFlow/actions/workflows/ci.yml)

**Fictional records only.** CareFlow is a portfolio project without clinical certification. Never enter real patient data.

![CareFlow operations dashboard with six active fictional visits in priority order, role-specific actions, department capacity and stock alerts](docs/workstation.png)

*The [overview component](src/components/careflow/overview-view.tsx) rendered locally with [fictional fixtures](src/lib/seed.ts).*

## Explore the clinic

- **Before sign-in**, choose any of six numbered stops on the [Three.js clinic tour](src/components/auth/clinic-tour.tsx). The model loads separately from the form. The controls still work as a directory on devices without WebGL.
- **During a shift**, the visit board orders active visits by priority and arrival time. Choose a name to inspect the record or use the action beside it to open the next task for your role.
- **To find a record**, press `/` and search by name, medical record number, phone, queue number or department. Enter opens a unique match or shows all matches in Patients. The [search query](src/server/repositories/patient-search.ts) includes people without visits, returns a row per visit and filters and sorts the full result set before showing 25 rows at a time.

## Follow a payment

1. A cashier selects **Mark paid**. The [workstation](src/components/careflow/careflow-app.tsx) sends the visit and invoice versions with a new request key. The server reads the amount from the stored invoice.
2. The [payment route](src/app/api/visits/%5Bid%5D/payment/route.ts) checks staff access. The [request handler](src/server/http/idempotency.ts) can replay a completed result for 24 hours when the same staff member retries the same operation with the original key and payload.
3. The [fulfillment service](src/server/services/fulfillment-service.ts) checks both versions, records the payment, marks the invoice paid and discharges the visit in one database transaction. A second cashier working from a stale copy gets a conflict.
4. The workstation reloads the [workspace snapshot](src/server/repositories/workspace-repository.ts) from PostgreSQL. The audit trail records the settlement.

The [concurrency tests](tests/integration/fulfillment-workflow.test.ts) exercise simultaneous payments, competing pharmacy requests and insufficient stock. The [request tests](tests/integration/mutation-infrastructure.test.ts) cover duplicate submissions, conflicting payloads and audit rollback.

## Run locally

Use Node.js 24, npm and Docker with Compose. Run the following PowerShell commands in a fresh checkout.

```powershell
npm ci
Copy-Item .env.example .env.local
```

Generate a separate value for each placeholder below and copy the output into `.env.local`. Keep these values private.

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))" # AUTH_SECRET
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))" # MFA_ENCRYPTION_KEY
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))" # RECOVERY_CODE_PEPPER
```

**Use a dedicated local database.** Check `DATABASE_URL` before continuing. The [seed script](prisma/seed.ts) replaces existing records with six departments, eight fictional patients and six staff invitations.

```powershell
npm run services:start
npm run db:generate
npm run db:deploy
npm run db:seed
npm run dev
```

Open [CareFlow](http://localhost:3000) and enter `admin@careflow.test` to explore all workspaces. Follow the single-use link in [Mailpit](http://localhost:8025), enroll an authenticator app and save the recovery codes when they appear. To stop PostgreSQL and Mailpit while retaining data, run `npm run services:stop`.

<details>
<summary>Optional local preview with one-click admin sign-in</summary>

Use a separate, disposable `careflow_preview` database on `127.0.0.1`. Set `DATABASE_URL` in `.env.local` to that database before running the migration and seed commands above. Then set `CAREFLOW_LOCAL_DEMO=1` and `AUTH_URL=http://localhost:3101` in the same file and start the preview.

```powershell
npm run dev -- --hostname 127.0.0.1 --port 3101
```

Choose **Continue as admin** at [local preview sign-in](http://localhost:3101/sign-in). This [development-only session](src/server/auth/local-demo.ts) leaves MFA enrollment unchanged. Stop the preview, remove the flag and restore the original database and app URLs before restarting normal email sign-in.

</details>

<details>
<summary>Staff invitations and access rules</summary>

| Role | Fictional account |
| --- | --- |
| Reception | `reception@careflow.test` |
| Nurse | `nurse@careflow.test` |
| Doctor | `doctor@careflow.test` |
| Pharmacy | `pharmacy@careflow.test` |
| Cashier | `cashier@careflow.test` |
| Admin | `admin@careflow.test` |

[Auth.js](src/auth.ts) uses invitation-only email links over SMTP. [Invitation checks](src/server/auth/invite-policy.ts) exclude unknown, suspended, deactivated and former staff accounts while keeping the browser response consistent.

There is no password login or public registration. The [proxy](src/proxy.ts) redirects visitors based on a cookie. Protected API routes independently [validate the session](src/server/auth/authorize.ts), MFA status and [role permissions](src/server/auth/permissions.ts). Sessions support revocation, absolute expiry and a 30-minute idle timeout. [MFA](src/server/auth/mfa-service.ts) includes TOTP replay protection, [AES-256-GCM encryption](src/server/auth/mfa-crypto.ts) for authenticator secrets and hashed recovery codes. [Private JSON responses](src/server/http/json-response.ts) use `Cache-Control: no-store`.

</details>

## Verify the workflows

Run `npm test` for the unit and contract suites after generating Prisma Client. Stop the development server before running the full suite. For integration and browser tests, use a disposable database named `careflow_test` and a dedicated Mailpit instance. The [test helpers](src/server/db/reset-test-db.ts) reset the test data and [Playwright setup](tests/e2e/global-setup.ts) clears the inbox.

```powershell
# With local services running, create the test database once.
docker compose exec -T postgres createdb -U careflow careflow_test
Copy-Item .env.test.example .env.test
npm run db:test:deploy
npx playwright install chromium
npm run verify
```

The [CI workflow](.github/workflows/ci.yml) runs on pull requests and pushes to `master`. It checks unit and PostgreSQL integration tests, lint, types, the production build, the browser journey and a high-severity dependency audit.

## Code map

| Area | Starting points |
| --- | --- |
| Data model | [Prisma schema](prisma/schema.prisma) · [PostgreSQL migrations](prisma/migrations) |
| Workflows | [Visits](src/server/services/visit-service.ts) · [Consultations](src/server/services/consultation-service.ts) · [Dispensing and billing](src/server/services/fulfillment-service.ts) |
| Read APIs | [Dashboard](src/app/api/dashboard/route.ts) · [Patients](src/app/api/patients/route.ts) · [Public database health check](src/app/api/health/route.ts) |
| Audit | [Write events](src/server/audit/write-audit-event.ts) · [Read events](src/server/repositories/audit-repository.ts) |

For a hosted demo, use HTTPS, a managed PostgreSQL database, separate migration credentials, independent environment secrets and an SMTP provider. Keep patient payloads, sign-in links, MFA secrets and recovery codes out of logs.
