import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-9 w-48 rounded-lg" />
      <Skeleton className="h-16 w-full max-w-2xl rounded-xl" />
      <Skeleton className="h-28 w-full rounded-2xl" />
    </div>
  );
}
