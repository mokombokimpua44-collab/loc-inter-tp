import { redirect } from "next/navigation";
import { DashboardLayout } from "@/components/dashboard-layout";
import { ProMessagerieClient } from "@/components/pro-messaging/pro-messagerie-client";
import { createClient } from "@/lib/supabase/server";

export default async function ProMessageriePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.id) {
    redirect("/login?next=/dashboard/pro/messagerie");
  }

  return (
    <DashboardLayout active="/dashboard/pro/messagerie">
      <ProMessagerieClient selfUserId={user.id} />
    </DashboardLayout>
  );
}
