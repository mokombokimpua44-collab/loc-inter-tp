import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div
      className="terrain-main mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-10"
      aria-busy
      aria-label="Chargement de la page"
    >
      <Skeleton className="h-10 w-3/5 max-w-md rounded-lg" />
      <Skeleton className="h-5 w-full max-w-lg rounded-md" />
      <div className="flex flex-col gap-3">
        <Skeleton className="h-14 w-full rounded-lg" />
        <Skeleton className="h-14 w-full rounded-lg" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-24 rounded-xl" />
      </div>
    </div>
  );
}
