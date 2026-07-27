import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { formatDistanceToNow, format } from "date-fns";

/**
 * Merges Tailwind classes
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formats a number with standard K/M/B suffixes
 */
export function fmt(num: number): string {
  if (num >= 1000000000) return (num / 1000000000).toFixed(2) + "B";
  if (num >= 1000000) return (num / 1000000).toFixed(2) + "M";
  if (num >= 1000) return (num / 1000).toFixed(1) + "K";
  return num.toString();
}

/**
 * Formats a price with dynamic decimal places based on magnitude
 */
export function fmtPrice(num: number): string {
  if (num >= 1000) return num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (num >= 1) return num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (num >= 0.01) return num.toLocaleString("en-US", { minimumFractionDigits: 4, maximumFractionDigits: 4 });
  return num.toLocaleString("en-US", { minimumFractionDigits: 6, maximumFractionDigits: 8 });
}

/**
 * Formats a percentage
 */
export function fmtPct(num: number): string {
  return (num > 0 ? "+" : "") + num.toFixed(2) + "%";
}

/**
 * Returns a human-readable "time ago" string
 */
export function timeAgo(date: Date | string | null): string {
  if (!date) return "";
  const parsedDate = typeof date === "string" ? new Date(date) : date;
  
  // Custom logic for "just now"
  const secondsAgo = Math.floor((new Date().getTime() - parsedDate.getTime()) / 1000);
  if (secondsAgo < 60) return "just now";
  
  return formatDistanceToNow(parsedDate, { addSuffix: true })
    .replace("about ", "")
    .replace(" hours", "h")
    .replace(" hour", "h")
    .replace(" minutes", "m")
    .replace(" minute", "m")
    .replace(" days", "d")
    .replace(" day", "d")
    .replace(" months", "mo")
    .replace(" month", "mo")
    .replace(" years", "y")
    .replace(" year", "y")
    .replace(" ago", " ago");
}

/**
 * Formats date for article display
 */
export function formatDate(date: Date | string | null): string {
  if (!date) return "";
  const parsedDate = typeof date === "string" ? new Date(date) : date;
  return format(parsedDate, "MMM d, yyyy");
}
