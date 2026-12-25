import { Brand } from "../brand";
import { SignInHelp } from "./sign-in-help";
import { localDemoOrigin } from "../../server/auth/local-demo";

export function AuthFrame({ eyebrow, title, detail, children, tour }: {
  eyebrow: string;
  title: string;
  detail: string;
  children: React.ReactNode;
  tour?: React.ReactNode;
}) {
  return (
    <main className="auth-layout">
      <header className="auth-header">
        <Brand />
        {!localDemoOrigin() && <SignInHelp />}
      </header>
      <div className={tour ? "auth-content" : "auth-content auth-verification"}>
        <section className="staff-pass" aria-labelledby="auth-title">
          <div className="pass-hook" aria-hidden="true"><i /></div>
          <p className="pass-label">{eyebrow}</p>
          <h1 id="auth-title">{title}</h1>
          <p className="auth-detail">{detail}</p>
          {children}
        </section>
        {tour}
      </div>
      <footer className="auth-footer">Use fictional patient records only</footer>
    </main>
  );
}
