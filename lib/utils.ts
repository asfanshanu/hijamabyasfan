import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback
}

/** "17:00:00" -> "5:00 pm" */
export function formatTime(t: string) {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "pm" : "am"}`;
}

/** Split a window like 17:00–20:00 into back-to-back slots of `minutes` each. */
export function splitIntoSlots(from: string, to: string, minutes: number): [string, string][] {
  const toMin = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  const toStr = (n: number) => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
  const out: [string, string][] = [];
  for (let s = toMin(from); s + minutes <= toMin(to); s += minutes) out.push([toStr(s), toStr(s + minutes)]);
  return out;
}
