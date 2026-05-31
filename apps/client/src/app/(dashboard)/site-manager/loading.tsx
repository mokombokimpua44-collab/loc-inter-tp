import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-9 w-56 rounded-lg" />
      <Skeleton className="h-16 w-full max-w-2xl rounded-xl" />
      <Skeleton className="h-24 w-full rounded-xl" />
    </div>
  );
}
