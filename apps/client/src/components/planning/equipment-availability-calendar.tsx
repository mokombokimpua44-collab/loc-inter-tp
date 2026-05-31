"use client";

import {
  addMonths,
  addWeeks,
  format,
  isSameMonth,
  isToday,
  max as dfMax,
  min as dfMin,
  parseISO,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  type BookingRow,
  dateFnsFrLocale,
  dayVisualStatus,
  monthGridDays,
  weekDaysContaining,
} from "@/lib/planning/bookings";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ViewMode = "week" | "month";

type Props = {
  toolId: string;
  bookings: BookingRow[];
  /** Loueur : clic pour bloquer / débloquer un jour */
  canBlockDates?: boolean;
  /** Locataire : clic pour choisir une plage (2 clics) */
  canPickRange?: boolean;
  selectedStart?: string;
  selectedEnd?: string;
  onRangeChange?: (start: string, end: string) => void;
  onBookingsChange?: () => void;
};

function statusClasses(s: ReturnType<typeof dayVisualStatus>) {
  switch (s) {
    case "booked":
      return "bg-danger/35 text-foreground ring-1 ring-danger/40";
    case "pending":
      return "bg-warning/40 text-foreground ring-1 ring-warning/50";
    default:
      return "bg-success/25 text-foreground ring-1 ring-success/30";
  }
}

export function EquipmentAvailabilityCalendar({
  toolId,
  bookings,
  canBlockDates = false,
  canPickRange = false,
  selectedStart,
  selectedEnd,
  onRangeChange,
  onBookingsChange,
}: Props) {
  const [view, setView] = useState<ViewMode>("week");
  const [anchor, setAnchor] = useState(() => new Date());
  const [rangeClick, setRangeClick] = useState<string | null>(null);
  const touchStartX = useRef<number | null>(null);

  const days =
    view === "week" ? weekDaysContaining(anchor) : monthGridDays(anchor);

  const goPrev = useCallback(() => {
    setAnchor((d) =>
      view === "week" ? addWeeks(d, -1) : addMonths(d, -1)
    );
  }, [view]);

  const goNext = useCallback(() => {
    setAnchor((d) =>
      view === "week" ? addWeeks(d, 1) : addMonths(d, 1)
    );
  }, [view]);

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    const startX = touchStartX.current;
    touchStartX.current = null;
    if (startX == null) return;
    const endX = e.changedTouches[0]?.clientX;
    if (endX == null) return;
    const dx = endX - startX;
    if (Math.abs(dx) < 48) return;
    if (dx < 0) goNext();
    else goPrev();
  };

  async function toggleBlock(dayIso: string) {
    try {
      const res = await fetch("/api/bookings/toggle-block", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toolId, date: dayIso }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error ?? "Impossible de modifier le blocage");
        return;
      }
      onBookingsChange?.();
    } catch {
      toast.error("Erreur réseau");
    }
  }

  function handleDayClick(dayIso: string) {
    if (canBlockDates) {
      void toggleBlock(dayIso);
      return;
    }
    if (!canPickRange || !onRangeChange) return;
    if (!rangeClick) {
      setRangeClick(dayIso);
      onRangeChange(dayIso, dayIso);
      return;
    }
    const a = parseISO(rangeClick);
    const b = parseISO(dayIso);
    const start = dfMin([a, b]).toISOString().slice(0, 10);
    const end = dfMax([a, b]).toISOString().slice(0, 10);
    setRangeClick(null);
    onRangeChange(start, end);
  }

  const inSelectedRange = (dayIso: string) => {
    if (!selectedStart || !selectedEnd) return false;
    const d = parseISO(dayIso);
    const s = parseISO(selectedStart);
    const e = parseISO(selectedEnd);
    return d >= s && d <= e;
  };

  useEffect(() => {
    if (canPickRange) return;
    const t = window.setTimeout(() => setRangeClick(null), 0);
    return () => window.clearTimeout(t);
  }, [canPickRange]);

  return (
    <div
      className="space-y-3"
      onTouchStart={view === "week" ? onTouchStart : undefined}
      onTouchEnd={view === "week" ? onTouchEnd : undefined}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-11 shrink-0"
            onClick={goPrev}
            aria-label="Période précédente"
          >
            <ChevronLeft className="size-5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-11 shrink-0"
            onClick={goNext}
            aria-label="Période suivante"
          >
            <ChevronRight className="size-5" />
          </Button>
        </div>
        <p className="min-w-0 flex-1 text-center text-base font-semibold sm:text-lg">
          {view === "week"
            ? `Semaine du ${format(days[0]!, "d MMM yyyy", { locale: dateFnsFrLocale })}`
            : format(anchor, "MMMM yyyy", { locale: dateFnsFrLocale })}
        </p>
        <div className="flex rounded-lg border p-0.5">
          <Button
            type="button"
            variant={view === "week" ? "secondary" : "ghost"}
            className="h-10 px-3 text-sm font-medium"
            onClick={() => setView("week")}
          >
            Semaine
          </Button>
          <Button
            type="button"
            variant={view === "month" ? "secondary" : "ghost"}
            className="h-10 px-3 text-sm font-medium"
            onClick={() => setView("month")}
          >
            Mois
          </Button>
        </div>
      </div>

      <p className="text-muted-foreground text-center text-xs sm:hidden">
        En vue semaine : glissez gauche / droite pour changer de semaine.
      </p>

      {view === "month" ? (
        <div className="text-muted-foreground grid grid-cols-7 gap-1.5 pb-1">
          {["lun", "mar", "mer", "jeu", "ven", "sam", "dim"].map((h) => (
            <div key={h} className="text-center text-xs font-semibold uppercase">
              {h}
            </div>
          ))}
        </div>
      ) : null}

      <div className="grid grid-cols-7 gap-1.5">
        {days.map((day) => {
          const iso = format(day, "yyyy-MM-dd");
          const vs = dayVisualStatus(iso, bookings);
          const interactive = canBlockDates || canPickRange;
          const mutedMonth =
            view === "month" && !isSameMonth(day, anchor);
          const sel = inSelectedRange(iso);

          return (
            <button
              key={iso}
              type="button"
              disabled={!interactive}
              onClick={() => interactive && handleDayClick(iso)}
              className={cn(
                "flex min-h-[52px] flex-col items-center justify-center rounded-xl px-1 py-2 text-sm font-medium transition-colors sm:min-h-14",
                statusClasses(vs),
                mutedMonth && "opacity-40",
                isToday(day) && "ring-2 ring-primary ring-offset-2",
                sel && "ring-2 ring-accent-orange ring-offset-1",
                interactive && "cursor-pointer active:scale-[0.98]",
                !interactive && "cursor-default"
              )}
            >
              <span className="text-[0.65rem] uppercase opacity-80 sm:text-xs">
                {format(day, "EEE", { locale: dateFnsFrLocale })}
              </span>
              <span className="text-base sm:text-lg">{format(day, "d")}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-4 text-sm">
        <span className="flex items-center gap-2">
          <span className="bg-success/40 size-4 rounded-md ring-1 ring-success/40" />
          Disponible
        </span>
        <span className="flex items-center gap-2">
          <span className="bg-warning/50 size-4 rounded-md ring-1 ring-warning/50" />
          En attente
        </span>
        <span className="flex items-center gap-2">
          <span className="bg-danger/40 size-4 rounded-md ring-1 ring-danger/40" />
          Indisponible / réservé
        </span>
      </div>
    </div>
  );
}
