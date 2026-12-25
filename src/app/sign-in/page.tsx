import { ArrowRight } from "lucide-react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "../../auth";
import { AuthFrame } from "../../components/auth/auth-frame";
import { ClinicTour } from "../../components/auth/clinic-tour";
import { SignInForm } from "./sign-in-form";
import { localDemoOrigin } from "../../server/auth/local-demo";
import { enterDemo } from "./demo-login";

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  const session = await auth();
  if (session?.user.localDemo || (session?.user.mfaEnrolled && session.user.mfaVerified)) redirect("/");
  const origin = localDemoOrigin();
  if (origin) {
    if ((await headers()).get("host") !== new URL(origin).host) redirect(origin + "/sign-in");
    return (
      <AuthFrame tour={<ClinicTour />} eyebrow="Local demo" title="Welcome to CareFlow" detail="Explore the clinic as an administrator with fictional patient records.">
        <form className="auth-form" action={enterDemo}>
          {(await searchParams).unavailable && <p className="auth-error" role="alert">The demo admin account is unavailable.</p>}
          <button className="auth-primary" type="submit">Continue as admin<ArrowRight size={17} /></button>
        </form>
      </AuthFrame>
    );
  }
  if (session?.user.mfaEnrolled) redirect("/verify-mfa");
  if (session?.user) redirect("/enroll-mfa");

  return (
    <AuthFrame tour={<ClinicTour />} eyebrow="Staff access" title="Sign in to your shift" detail="We’ll send a secure link to your work email.">
      <SignInForm showLocalInbox={process.env.NODE_ENV !== "production"} />
    </AuthFrame>
  );
}
