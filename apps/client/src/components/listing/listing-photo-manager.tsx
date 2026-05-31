"use client";

import Image from "next/image";
import { Camera, GripVertical, Trash2, Upload } from "lucide-react";
import { useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const MAX_LISTING_PHOTOS = 10;

export type ListingPhotoItem =
  | { id: string; kind: "url"; url: string }
  | { id: string; kind: "file"; file: File; preview: string };

type Props = {
  items: ListingPhotoItem[];
  onChange: (next: ListingPhotoItem[]) => void;
  disabled?: boolean;
};

export function listingPhotosToDraftUrls(items: ListingPhotoItem[]): string[] {
  return items
    .filter((i): i is ListingPhotoItem & { kind: "url" } => i.kind === "url")
    .map((i) => i.url);
}

export function draftUrlsToPhotoItems(urls: string[]): ListingPhotoItem[] {
  return urls.map((url) => ({
    id: crypto.randomUUID(),
    kind: "url" as const,
    url,
  }));
}

export function ListingPhotoManager({ items, onChange, disabled }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const dragFrom = useRef<number | null>(null);

  const addFiles = useCallback(
    (list: FileList | null) => {
      if (!list?.length) return;
      const next = [...items];
      for (const file of Array.from(list)) {
        if (!file.type.startsWith("image/")) continue;
        if (next.length >= MAX_LISTING_PHOTOS) break;
        next.push({
          id: crypto.randomUUID(),
          kind: "file",
          file,
          preview: URL.createObjectURL(file),
        });
      }
      onChange(next);
    },
    [items, onChange]
  );

  const removeAt = (idx: number) => {
    const row = items[idx];
    if (row?.kind === "file") URL.revokeObjectURL(row.preview);
    onChange(items.filter((_, i) => i !== idx));
  };

  const move = (from: number, to: number) => {
    if (from === to || from < 0 || to < 0) return;
    if (from >= items.length || to >= items.length) return;
    const next = [...items];
    const [sp] = next.splice(from, 1);
    next.splice(to, 0, sp);
    onChange(next);
  };

  return (
    <div className="space-y-3">
      <div
        className={cn(
          "rounded-xl border-2 border-dashed border-primary/25 bg-muted/30 p-6 text-center transition-colors",
          !disabled && "hover:border-accent-orange/50"
        )}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (disabled) return;
          addFiles(e.dataTransfer.files);
        }}
      >
        <Upload className="mx-auto size-10 text-muted-foreground" aria-hidden />
        <p className="mt-2 text-lg font-semibold text-foreground">
          Photos du matériel
        </p>
        <p className="text-base text-muted-foreground">
          Glissez-déposez jusqu’à {MAX_LISTING_PHOTOS} images — ou prenez une photo
          sur mobile.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            disabled={disabled}
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = "";
            }}
          />
          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            disabled={disabled}
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = "";
            }}
          />
          <Button
            type="button"
            variant="secondary"
            className="min-h-12 px-5 text-base"
            disabled={disabled || items.length >= MAX_LISTING_PHOTOS}
            onClick={() => fileRef.current?.click()}
          >
            <Upload className="size-5" />
            Fichiers
          </Button>
          <Button
            type="button"
            variant="outline"
            className="min-h-12 px-5 text-base"
            disabled={disabled || items.length >= MAX_LISTING_PHOTOS}
            onClick={() => cameraRef.current?.click()}
          >
            <Camera className="size-5" />
            Caméra
          </Button>
        </div>
      </div>

      {items.length > 0 ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {items.map((item, idx) => (
            <li
              key={item.id}
              draggable={!disabled}
              onDragStart={() => {
                dragFrom.current = idx;
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const from = dragFrom.current;
                dragFrom.current = null;
                if (from == null || disabled) return;
                move(from, idx);
              }}
              className="relative aspect-square overflow-hidden rounded-xl border bg-card shadow-sm"
            >
              <Image
                src={item.kind === "url" ? item.url : item.preview}
                alt=""
                fill
                className="object-cover"
                sizes="120px"
                unoptimized={item.kind === "file" || item.url.startsWith("blob:")}
              />
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-black/55 p-1.5">
                <span
                  className="cursor-grab touch-none p-1 text-white active:cursor-grabbing"
                  title="Glisser pour réordonner"
                >
                  <GripVertical className="size-5" />
                </span>
                <Button
                  type="button"
                  size="icon-sm"
                  variant="destructive"
                  className="size-10 shrink-0"
                  disabled={disabled}
                  onClick={() => removeAt(idx)}
                >
                  <Trash2 className="size-4" />
                  <span className="sr-only">Supprimer</span>
                </Button>
              </div>
              <span className="absolute left-2 top-2 rounded-md bg-black/50 px-2 py-0.5 text-sm font-medium text-white">
                {idx + 1}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
