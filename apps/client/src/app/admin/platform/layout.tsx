import { requirePlatformAdmin } from "@/lib/auth/platform-access";

export default async function AdminPlatformLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requirePlatformAdmin("/admin/platform");
  return children;
}
