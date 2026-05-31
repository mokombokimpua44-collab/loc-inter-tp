import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof Blob)) {
    return NextResponse.json({ error: "Fichier manquant" }, { status: 400 });
  }

  const bucketRaw = String(form.get("bucket") ?? "tool-images");
  const bucket =
    bucketRaw === "equipment" || bucketRaw === "tool-images"
      ? bucketRaw
      : "tool-images";

  const path = `${user.id}/${Date.now()}-${(file as File).name || "image"}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { data, error } = await supabase.storage.from(bucket).upload(path, buffer, {
    contentType: (file as File).type || "image/jpeg",
    upsert: false,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const { data: pub } = supabase.storage.from(bucket).getPublicUrl(data.path);

  return NextResponse.json({ path: data.path, publicUrl: pub.publicUrl });
}
