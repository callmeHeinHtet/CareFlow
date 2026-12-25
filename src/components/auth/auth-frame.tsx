import { FlaskConical } from "lucide-react";
import { Brand } from "../brand";
import { ClinicTour } from "./clinic-tour";
import { SignInHelp } from "./sign-in-help";
import { localDemoOrigin } from "../../server/auth/local-demo";

export function AuthFrame({ eyebrow, title, detail, children }: {
  eyebrow: string;
  title: string;
  detail: string;
  children: React.ReactNode;
}) {
  return (
    <main className="auth-layout">
      <header className="auth-header">
        <Brand />
        {!localDemoOrigin() && <SignInHelp />}
      </header>
      <div className="auth-content">
        <section className="staff-pass" aria-labelledby="auth-title">
          <div className="pass-hook" aria-hidden="true"><i /></div>
          <div className="pass-label">{eyebrow}</div>
          <h1 id="auth-title">{title}</h1>
          <p className="auth-detail">{detail}</p>
          {children}
        </section>
        <ClinicTour />
      </div>
      <footer className="auth-footer"><FlaskConical size={15} />Demo workspace <span /> Fictional records only</footer>
    </main>
  );
}
