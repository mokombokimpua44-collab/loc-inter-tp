import Image from "next/image";
import { DECOR_IMAGES } from "@/lib/media/unsplash";

const GALLERY_DECOR = DECOR_IMAGES;

const HERO_COLLAGE = GALLERY_DECOR.slice(0, 4);

/** Bandeau galerie dense (sous le hero ou entre sections). */
export function DecorativePhotoGallery({
  title = "Ambiance chantier",
  subtitle = "Location pro, matériel vérifié, livraison sur secteur.",
}: {
  title?: string;
  subtitle?: string;
}) {
  return (
    <section className="border-y border-white/10 bg-muted/20 py-12 sm:py-16 dark:bg-white/[0.03]">
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="font-heading text-2xl font-bold tracking-tight">{title}</h2>
        <p className="text-muted-foreground mt-1 max-w-2xl text-sm sm:text-base">
          {subtitle}
        </p>
        <div className="mt-8 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:gap-3">
          {GALLERY_DECOR.map((item) => (
            <div
              key={item.src}
              className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-white/10 bg-muted/40 shadow-lg ring-1 ring-white/5 transition duration-500 hover:ring-primary/35"
            >
              <Image
                src={item.src}
                alt={item.alt}
                fill
                className="object-cover transition duration-700 ease-out group-hover:scale-[1.04]"
                sizes="(max-width:640px) 50vw, 25vw"
                quality={88}
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 to-transparent" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Collage décoratif 2×2 pour colonne droite du hero (desktop). */
export function DecorativeHeroCollage() {
  return (
    <div className="relative hidden lg:block">
      <div className="grid max-h-[min(420px,50vh)] grid-cols-2 gap-3">
        {HERO_COLLAGE.map((item, i) => (
          <div
            key={item.src}
            className="premium-glass premium-float-slow relative aspect-square overflow-hidden rounded-2xl border border-white/15 shadow-2xl ring-1 ring-white/10"
            style={{ animationDelay: `${i * 0.6}s` }}
          >
            <Image
              src={item.src}
              alt={item.alt}
              fill
              className="object-cover transition duration-700 ease-out hover:scale-105"
              sizes="(max-width:1024px) 0px, 200px"
              quality={88}
              priority={i < 2}
            />
          </div>
        ))}
      </div>
      <div
        className="pointer-events-none absolute -right-6 -top-6 size-32 rounded-full bg-primary/10 blur-3xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -bottom-8 -left-8 size-40 rounded-full bg-accent-orange/18 blur-3xl"
        aria-hidden
      />
    </div>
  );
}

/** Rangée horizontale de vignettes (mobile / complément). */
export function DecorativePhotoStrip() {
  const strip = GALLERY_DECOR.slice(0, 6);
  return (
    <div className="-mx-4 flex gap-2 overflow-x-auto pb-2 pt-4 px-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible lg:grid-cols-6">
      {strip.map((item) => (
        <div
          key={item.src}
          className="relative aspect-[3/2] w-40 shrink-0 overflow-hidden rounded-lg border bg-muted sm:w-auto sm:aspect-[4/3]"
        >
          <Image
            src={item.src}
            alt={item.alt}
            fill
            className="object-cover"
            sizes="160px"
            quality={85}
          />
        </div>
      ))}
    </div>
  );
}
