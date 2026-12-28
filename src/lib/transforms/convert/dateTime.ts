import { normalizeLocale } from "../../text";
import { ExecutionResult, TransformSettings, joinLines, splitLinesPreserveEmpty } from "../../types";

export type DateTimeTarget = "iso" | "datetime" | "unixSeconds" | "unixMs" | "utc" | "local";

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function parseDateLine(raw: string): Date | null {
  if (/^-?\d{10}$/.test(raw)) {
    const date = new Date(Number(raw) * 1000);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  if (/^-?\d{10}\.\d{1,6}$/.test(raw)) {
    const date = new Date(Math.round(Number(raw) * 1000));
    return Number.isNaN(date.getTime()) ? null : date;
  }
  if (/^-?\d{13}$/.test(raw)) {
    const date = new Date(Number(raw));
    return Number.isNaN(date.getTime()) ? null : date;
  }

  // Treat bare "YYYY-MM-DD HH:mm:ss" strings without a timezone suffix as UTC for deterministic round-trips.
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(raw) ? `${raw.replace(" ", "T")}Z` : raw;
  const timestamp = Date.parse(normalized);
  if (Number.isNaN(timestamp)) {
    return null;
  }
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDateLine(date: Date, target: DateTimeTarget, settings: TransformSettings): string {
  switch (target) {
    case "iso":
      return date.toISOString();
    case "datetime":
      return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())} ${pad2(
        date.getUTCHours(),
      )}:${pad2(date.getUTCMinutes())}:${pad2(date.getUTCSeconds())}`;
    case "unixSeconds":
      return Math.floor(date.getTime() / 1000).toString();
    case "unixMs":
      return date.getTime().toString();
    case "utc":
      return date.toUTCString();
    case "local": {
      const locale = normalizeLocale(settings.customLocale);
      try {
        return new Intl.DateTimeFormat(locale, {
          dateStyle: "medium",
          timeStyle: "medium",
        }).format(date);
      } catch {
        return date.toLocaleString();
      }
    }
  }
}

/**
 * Converts dates/timestamps line-by-line.
 * Note: `datetime` outputs and parses bare `YYYY-MM-DD HH:mm:ss` strings as UTC for deterministic round-trips.
 */
export function convertDateTime(input: string, target: DateTimeTarget, settings: TransformSettings): ExecutionResult {
  const lines = splitLinesPreserveEmpty(input);
  const outputLines: string[] = [];
  let hasValid = false;
  let hasInvalid = false;

  for (const originalLine of lines) {
    const trimmed = originalLine.trim();
    if (trimmed.length === 0) {
      outputLines.push(originalLine);
      continue;
    }

    const parsed = parseDateLine(trimmed);
    if (!parsed) {
      hasInvalid = true;
      outputLines.push(originalLine);
      continue;
    }

    outputLines.push(formatDateLine(parsed, target, settings));
    hasValid = true;
  }

  if (hasInvalid && !hasValid) {
    throw new Error("Failed to parse any lines as valid dates or timestamps.");
  }

  return {
    output: joinLines(outputLines),
    warning: hasInvalid ? "Some lines could not be parsed as dates and were left unchanged." : undefined,
  };
}
