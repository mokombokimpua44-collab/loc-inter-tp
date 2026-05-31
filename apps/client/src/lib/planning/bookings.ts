import {
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  isValid,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { fr } from "date-fns/locale";

export type BookingStatus = "pending" | "confirmed" | "blocked";

export type BookingRow = {
  id: string;
  tool_id: string;
  tenant_id?: string;
  start_date: string;
  end_date: string;
  status: BookingStatus;
  client_id?: string | null;
  reservation_id?: string | null;
};

/** Inclusive date ranges overlap. */
export function rangesOverlapInclusive(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string
): boolean {
  const as = parseISO(aStart);
  const ae = parseISO(aEnd);
  const bs = parseISO(bStart);
  const be = parseISO(bEnd);
  if (![as, ae, bs, be].every(isValid)) return false;
  return ae >= bs && be >= as;
}

export function bookingCoversDay(booking: BookingRow, dayIso: string): boolean {
  return rangesOverlapInclusive(
    dayIso,
    dayIso,
    booking.start_date,
    booking.end_date
  );
}

/** True if [start,end] touches any blocking booking (pending hold, confirmed, or manual block). */
export function rangeConflictsWithBookings(
  start: string,
  end: string,
  bookings: BookingRow[]
): boolean {
  return bookings.some((b) =>
    rangesOverlapInclusive(start, end, b.start_date, b.end_date)
  );
}

export type DayVisualStatus = "available" | "pending" | "booked";

export function dayVisualStatus(
  dayIso: string,
  bookings: BookingRow[]
): DayVisualStatus {
  let pending = false;
  for (const b of bookings) {
    if (!bookingCoversDay(b, dayIso)) continue;
    if (b.status === "blocked" || b.status === "confirmed") return "booked";
    if (b.status === "pending") pending = true;
  }
  if (pending) return "pending";
  return "available";
}

export function weekDaysContaining(date: Date): Date[] {
  const start = startOfWeek(date, { weekStartsOn: 1 });
  const end = endOfWeek(date, { weekStartsOn: 1 });
  return eachDayOfInterval({ start, end });
}

export function monthGridDays(month: Date): Date[] {
  const start = startOfWeek(startOfMonth(month), { weekStartsOn: 1 });
  const end = endOfWeek(endOfMonth(month), { weekStartsOn: 1 });
  return eachDayOfInterval({ start, end });
}

export { fr as dateFnsFrLocale };
