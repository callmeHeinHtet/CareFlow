import { redirect } from "next/navigation";
import { auth } from "../../auth";
import { AuthFrame } from "../../components/auth/auth-frame";
import { MfaForm } from "./mfa-form";
import { localDemoOrigin } from "../../server/auth/local-demo";

export default async function VerifyMfaPage() {
  if (localDemoOrigin()) redirect("/sign-in");
  const session = await auth();
  if (!session?.user) redirect("/sign-in");
  if (!session.user.mfaEnrolled) redirect("/enroll-mfa");
  if (session.user.mfaVerified) redirect("/");

  return (
    <AuthFrame eyebrow="Staff access" title="Verify your sign-in" detail="Use your authenticator app or a saved recovery code">
      <MfaForm />
    </AuthFrame>
  );
}
