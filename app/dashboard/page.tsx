import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { isNoteView } from "@/lib/notes";
import { getSessionUser } from "@/lib/session";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login?next=/dashboard");
  }

  const params = await searchParams;
  const initialView = isNoteView(params.view) ? params.view : "all";

  return (
    <DashboardShell
      user={{ name: user.name, email: user.email, image: user.image }}
      initialView={initialView}
    />
  );
}
