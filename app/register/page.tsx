import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";
import { getSessionUser } from "@/lib/session";

export default async function RegisterPage() {
  // Already signed in (e.g. browser Back after registering)? Go to the
  // dashboard instead of showing the sign-up form again.
  const user = await getSessionUser();
  if (user) {
    redirect("/dashboard");
  }
  return (
    <AuthShell
      title="Create your account"
      subtitle="One account — your notes follow you everywhere."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-brand-700 hover:underline dark:text-brand-300"
          >
            Sign in
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
