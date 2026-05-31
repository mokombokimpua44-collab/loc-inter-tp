import Link from "next/link";
import { ToolCard } from "@/components/tool-card";
import { Button } from "@/components/ui/button";
import { listTools } from "@/lib/data/tools";

export default async function PlomberiePage() {
  const tools = await listTools({
    category: "plomberie",
    limit: 24,
    offset: 0,
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Plomberie</h1>
          <p className="text-muted-foreground mt-1">
            Inspection, débouchage, outillage pro.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/catalogue">Tout le catalogue</Link>
        </Button>
      </div>
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((t, i) => (
          <ToolCard key={t.id} tool={t} index={i} />
        ))}
      </div>
    </div>
  );
}
