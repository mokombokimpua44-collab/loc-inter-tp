"use client";

import Calendar from "react-calendar";

export function ProductCalendarPreview() {
  return <Calendar locale="fr-FR" value={new Date()} />;
}
