import { NextResponse } from "next/server";
import { getPostLoginPath } from "@/lib/auth/post-login-redirect";

export const dynamic = "force-dynamic";

export async function GET() {
  const path = await getPostLoginPath();
  return NextResponse.json({ path });
}
