"use client";

import { useCallback, useEffect, useState } from "react";
import { BookingForm } from "@/components/booking-form";
import { EquipmentAvailabilityCalendar } from "@/components/planning/equipment-availability-calendar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Tool } from "@/lib/database.types";
import { hasSupabase } from "@/lib/env";
import type { BookingRow } from "@/lib/planning/bookings";
import { createClient } from "@/lib/supabase/client";

type Props = {
  tool: Tool;
  canBlockDates: boolean;
};

export function ToolAvailabilitySection({ tool, canBlockDates }: Props) {
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const supabaseEnabled = hasSupabase();

  const refresh = useCallback(async () => {
    if (!supabaseEnabled) return;
    const supabase = createClient();
    const { data, error } = await supabase
      .from("bookings")
      .select("*")
      .eq("tool_id", tool.id)
      .order("start_date", { ascending: true });
    if (!error && data) {
      setBookings(data as BookingRow[]);
    }
  }, [supabaseEnabled, tool.id]);

  useEffect(() => {
    if (!supabaseEnabled) return;

    const t = window.setTimeout(() => {
      void refresh();
    }, 0);
    const supabase = createClient();
    const channel = supabase
      .channel(`bookings-tool-${tool.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "bookings",
          filter: `tool_id=eq.${tool.id}`,
        },
        () => {
          void refresh();
        }
      )
      .subscribe();

    return () => {
      window.clearTimeout(t);
      void supabase.removeChannel(channel);
    };
  }, [supabaseEnabled, tool.id, refresh]);

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle>Planning & disponibilité</CardTitle>
          <CardDescription>
            {canBlockDates
              ? "Temps réel : cliquez sur un jour pour bloquer ou libérer (loueur)."
              : "Temps réel : les créneaux réservés ou en attente se mettent à jour automatiquement."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <EquipmentAvailabilityCalendar
            toolId={tool.id}
            bookings={bookings}
            canBlockDates={canBlockDates}
            canPickRange={!canBlockDates}
            selectedStart={start}
            selectedEnd={end}
            onRangeChange={(s, e) => {
              setStart(s);
              setEnd(e);
            }}
            onBookingsChange={refresh}
          />
        </CardContent>
      </Card>

      <BookingForm
        tool={tool}
        bookings={bookings}
        start={start}
        end={end}
        onDatesChange={(s, e) => {
          setStart(s);
          setEnd(e);
        }}
      />
    </div>
  );
}
