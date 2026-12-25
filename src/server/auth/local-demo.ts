export const demoEmail = "admin@careflow.test";
export const demoTokenPrefix = "local-demo-";

// Only the opt-in development server with its separate fictional database can issue or use these sessions.
export function localDemoOrigin() {
  if (process.env.NODE_ENV !== "development" || process.env.CAREFLOW_LOCAL_DEMO !== "1") return null;
  const db = URL.parse(process.env.DATABASE_URL ?? "");
  const app = URL.parse(process.env.AUTH_URL ?? "");
  if (db?.hostname !== "127.0.0.1" || db.pathname !== "/careflow_preview") return null;
  if (app?.protocol !== "http:" || app.hostname !== "localhost") return null;
  return app.origin;
}

export function isLocalDemoSession(token: string, email: string, role?: string) {
  return token.startsWith(demoTokenPrefix) && email === demoEmail && role === "ADMIN" && !!localDemoOrigin();
}
