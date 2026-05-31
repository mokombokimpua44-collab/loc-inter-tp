import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Utilitaire `cn` partagé (client / admin / futurs packages). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
