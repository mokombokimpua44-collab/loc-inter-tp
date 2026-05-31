"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function ImageUploader({
  onUploaded,
}: {
  onUploaded?: (urls: string[]) => void;
}) {
  const [busy, setBusy] = useState(false);

  const onDrop = useCallback(
    async (files: FileList | null) => {
      if (!files?.length) return;
      setBusy(true);
      const urls: string[] = [];
      try {
        for (const file of Array.from(files)) {
          const fd = new FormData();
          fd.append("file", file);
          const res = await fetch("/api/upload", {
            method: "POST",
            body: fd,
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error ?? "Upload échoué");
          urls.push(data.publicUrl as string);
        }
        onUploaded?.(urls);
        toast.success("Images téléversées");
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Erreur upload");
      } finally {
        setBusy(false);
      }
    },
    [onUploaded]
  );

  return (
    <div
      className="rounded-xl border-2 border-dashed p-8 text-center cursor-pointer hover:bg-muted/40 transition"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        onDrop(e.dataTransfer.files);
      }}
    >
      <input
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        id="uploader"
        onChange={(e) => onDrop(e.target.files)}
      />
      <label htmlFor="uploader" className="block cursor-pointer">
        <p className="font-medium">Glissez-déposez vos photos</p>
        <p className="text-sm text-muted-foreground mt-1">
          ou cliquez pour sélectionner (Supabase Storage)
        </p>
      </label>
      {busy && (
        <Button type="button" variant="ghost" className="mt-4" disabled>
          Envoi…
        </Button>
      )}
    </div>
  );
}
