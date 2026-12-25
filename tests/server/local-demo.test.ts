import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isLocalDemoSession, localDemoOrigin } from "../../src/server/auth/local-demo";

describe("local demo login", () => {
  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("CAREFLOW_LOCAL_DEMO", "1");
    vi.stubEnv("AUTH_URL", "http://localhost:3101");
    vi.stubEnv("DATABASE_URL", "postgresql://127.0.0.1:55436/careflow_preview");
  });
  afterEach(() => { vi.unstubAllEnvs(); });

  it("recognizes only the demo session of the seeded admin", () => {
    expect(localDemoOrigin()).toBe("http://localhost:3101");
    expect(isLocalDemoSession("local-demo-example", "admin@careflow.test", "ADMIN")).toBe(true);
    expect(isLocalDemoSession("ordinary-session", "admin@careflow.test", "ADMIN")).toBe(false);
    expect(isLocalDemoSession("local-demo-example", "other@careflow.test", "ADMIN")).toBe(false);
    expect(isLocalDemoSession("local-demo-example", "admin@careflow.test", "NURSE")).toBe(false);
  });

  it.each([
    ["NODE_ENV", "production"],
    ["CAREFLOW_LOCAL_DEMO", "0"],
    ["AUTH_URL", "https://careflow.example"],
    ["DATABASE_URL", "postgresql://db.example/careflow_preview"],
    ["DATABASE_URL", "postgresql://127.0.0.1/careflow"],
  ])("disables new and existing demo sessions with %s=%s", (name, value) => {
    vi.stubEnv(name, value);
    expect(localDemoOrigin()).toBeNull();
    expect(isLocalDemoSession("local-demo-example", "admin@careflow.test", "ADMIN")).toBe(false);
  });
});
