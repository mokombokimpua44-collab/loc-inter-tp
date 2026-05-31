import { DashboardLayout } from "@/components/dashboard-layout";
import { DashboardProClient } from "@/components/vendee/dashboard-pro-client";

export default async function DashboardProPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const sp = await searchParams;
  return (
    <DashboardLayout active="/dashboard/pro">
      <DashboardProClient defaultTab={sp.tab} />
    </DashboardLayout>
  );
}
