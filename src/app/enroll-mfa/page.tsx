import { redirect } from "next/navigation";
import { auth } from "../../auth";
import { AuthFrame } from "../../components/auth/auth-frame";
import { EnrollmentForm } from "./enrollment-form";
import { localDemoOrigin } from "../../server/auth/local-demo";

export default async function EnrollMfaPage() {
  if (localDemoOrigin()) redirect("/sign-in");
  const session = await auth();
  if (!session?.user) redirect("/sign-in");
  if (session.user.mfaEnrolled && session.user.mfaVerified) redirect("/");
  if (session.user.mfaEnrolled) redirect("/verify-mfa");

  return (
    <AuthFrame eyebrow="Staff account setup" title="Two-step sign-in" detail="After you open your email link, CareFlow asks for a code from your authenticator app">
      <EnrollmentForm />
    </AuthFrame>
  );
}
