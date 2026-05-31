export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { OpsShell } from "@/components/ops-shell";
import { createClient } from "@/lib/supabase/server";
import { canAccessOps } from "@/lib/ops-access";

export default async function ConsoleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const ok = await canAccessOps(supabase);
  if (!ok) {
    redirect("/unauthorized");
  }

  return <OpsShell title="Console">{children}</OpsShell>;
}
