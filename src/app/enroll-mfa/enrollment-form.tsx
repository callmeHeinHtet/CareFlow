"use client";

import { ArrowRight, Check, Copy } from "lucide-react";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type Enrollment = { secret: string; uri: string };

export function EnrollmentForm() {
  const router = useRouter();
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [token, setToken] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function begin() {
    setPending(true); setError("");
    const response = await fetch("/api/auth/mfa/setup", { method: "POST", headers: { "Content-Type": "application/json" } });
    const body = await response.json();
    if (response.ok) setEnrollment(body.data);
    else setError(body.error?.message ?? "MFA setup could not be started");
    setPending(false);
  }

  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPending(true); setError("");
    const response = await fetch("/api/auth/mfa/setup", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) });
    const body = await response.json();
    if (response.ok) setRecoveryCodes(body.data.recoveryCodes);
    else setError(body.error?.message ?? "The code could not be verified");
    setPending(false);
  }

  if (recoveryCodes) {
    return (
      <div className="auth-form">
        <div className="auth-callout success"><Check aria-hidden="true" /><div><strong>Authenticator connected</strong><p>Save these recovery codes before you leave. Each works once, and you won’t see them again.</p></div></div>
        <div className="recovery-grid mono" aria-label="Recovery codes">{recoveryCodes.map((code) => <code key={code}>{code}</code>)}</div>
        <button className="auth-secondary" type="button" onClick={() => void navigator.clipboard.writeText(recoveryCodes.join("\n"))}><Copy aria-hidden="true" />Copy all codes</button>
        <button className="auth-primary" type="button" onClick={() => { router.replace("/"); router.refresh(); }}>Enter CareFlow<ArrowRight aria-hidden="true" /></button>
      </div>
    );
  }

  if (!enrollment) {
    return (
      <div className="auth-form">
        <p className="auth-help">Open 1Password, Google Authenticator, Microsoft Authenticator or another app that supports time-based codes</p>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="auth-primary" type="button" onClick={() => void begin()} disabled={pending}>{pending ? "Starting setup…" : "Start secure setup"}</button>
      </div>
    );
  }

  return (
    <form className="auth-form" onSubmit={confirm}>
      <div className="setup-step"><span>1</span><div><strong>Add CareFlow to your app</strong><p>Choose manual entry and paste this setup key</p></div></div>
      <div className="secret-key mono"><code>{enrollment.secret}</code><button type="button" aria-label="Copy setup key" onClick={() => void navigator.clipboard.writeText(enrollment.secret)}><Copy aria-hidden="true" /></button></div>
      <details className="auth-uri"><summary>Show full setup URI</summary><code className="mono">{enrollment.uri}</code></details>
      <div className="setup-step"><span>2</span><div><strong>Verify your app</strong><p>Enter the six-digit code shown for CareFlow</p></div></div>
      <label htmlFor="enrollment-token">Verification code</label>
      <input className="auth-code-input mono" id="enrollment-token" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} placeholder="000000" value={token} onChange={(event) => setToken(event.target.value.replace(/\D/g, ""))} required autoFocus />
      {error && <p className="auth-error" role="alert">{error}</p>}
      <button className="auth-primary" type="submit" disabled={pending || token.length !== 6}>{pending ? "Verifying…" : "Verify and finish"}<ArrowRight aria-hidden="true" /></button>
    </form>
  );
}
