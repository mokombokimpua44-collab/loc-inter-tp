"use client";

import { SafeToolImage } from "@/components/safe-tool-image";
import { getPublicEnv } from "@/lib/env";
import { pickToolImageUrl } from "@/lib/media/tool-image";
import { defaultToolFallbackImage } from "@/lib/media/unsplash";

type Props = {
  title: string;
  images: string[];
};

export function OutilGallery({ title, images }: Props) {
  const { supabaseUrl } = getPublicEnv();
  const fallback = defaultToolFallbackImage();
  const opts = { supabasePublicUrl: supabaseUrl };
  const main = pickToolImageUrl(images, fallback, opts);
  const thumbSlots = images.slice(1, 5);

  return (
    <div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border bg-muted">
        <SafeToolImage
          src={main}
          fallback={fallback}
          alt={title}
          fill
          className="object-cover"
          priority
          quality={90}
          sizes="(max-width:1024px) 100vw, 50vw"
        />
      </div>
      {thumbSlots.length > 0 ? (
        <div className="mt-4 grid grid-cols-4 gap-2">
          {thumbSlots.map((raw, idx) => {
            const src = pickToolImageUrl([raw], fallback, opts);
            return (
              <div
                key={`${idx}-${raw || "x"}`}
                className="relative aspect-square overflow-hidden rounded-lg border"
              >
                <SafeToolImage
                  src={src}
                  fallback={fallback}
                  alt=""
                  fill
                  className="object-cover"
                  quality={85}
                  sizes="(max-width:1024px) 22vw, 120px"
                />
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
