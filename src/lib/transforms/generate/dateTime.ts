import { normalizeLocale } from "../../text";
import { TransformSettings } from "../../types";

export function insertFact(
  what: "date" | "localDate" | "time" | "localTime" | "timestamp" | "localTimestamp" | "utcTimestamp" | "unixTimestamp",
  settings: TransformSettings,
): string {
  const locale = normalizeLocale(settings.customLocale);
  switch (what) {
    case "date":
      return new Date().toLocaleDateString("en-US");
    case "localDate":
      return new Date().toLocaleDateString(locale);
    case "time":
      return new Date().toLocaleTimeString("en-US");
    case "localTime":
      return new Date().toLocaleTimeString(locale);
    case "timestamp":
      return new Date().toLocaleString("en-US");
    case "localTimestamp":
      return new Date().toLocaleString(locale);
    case "utcTimestamp":
      return new Date().toISOString();
    case "unixTimestamp":
      return Math.floor(Date.now() / 1000).toString();
  }
}
