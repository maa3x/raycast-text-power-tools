import { faker as fakerEN } from "@faker-js/faker/locale/en";
import { normalizeCount } from "../../params";
import { joinLines } from "../../types";

export type FakeDateTimeField =
  "date" | "time12" | "time24" | "timezone" | "weekdayShort" | "weekdayLong" | "monthShort" | "monthLong" | "calendar";

let _time12Formatter: Intl.DateTimeFormat | undefined;
let _monthNameFormatter: Intl.DateTimeFormat | undefined;

function getTime12Formatter(): Intl.DateTimeFormat {
  return (_time12Formatter ??= new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
    timeZone: "UTC",
  }));
}

function getMonthNameFormatter(): Intl.DateTimeFormat {
  return (_monthNameFormatter ??= new Intl.DateTimeFormat("en-US", {
    month: "long",
    timeZone: "UTC",
  }));
}

function formatAsciiCalendar(date: Date): string {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const monthName = getMonthNameFormatter().format(new Date(Date.UTC(year, month, 1)));
  const header = "Su Mo Tu We Th Fr Sa";
  const rawTitle = `${monthName} ${year}`;
  const leftPad = Math.max(0, Math.floor((header.length - rawTitle.length) / 2));
  const titleLine = " ".repeat(leftPad) + rawTitle;

  const firstDay = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

  const cells: string[] = [];
  for (let i = 0; i < firstDay; i++) {
    cells.push("  ");
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(String(day).padStart(2, " "));
  }

  const lines = [titleLine, header];
  for (let i = 0; i < cells.length; i += 7) {
    lines.push(cells.slice(i, i + 7).join(" "));
  }
  return joinLines(lines);
}

export function generateFakeDateTime(field: FakeDateTimeField, count: number): string {
  const n = normalizeCount(count);
  if (field === "calendar") {
    return Array.from({ length: n }, () => formatAsciiCalendar(fakerEN.date.anytime())).join("\n\n");
  }
  return joinLines(
    Array.from({ length: n }, () => {
      switch (field) {
        case "date":
          return fakerEN.date.anytime().toISOString().slice(0, 10);
        case "time12":
          return getTime12Formatter().format(fakerEN.date.anytime());
        case "time24":
          return fakerEN.date.anytime().toISOString().slice(11, 19);
        case "timezone":
          return fakerEN.location.timeZone();
        case "weekdayShort":
          return fakerEN.date.weekday({ abbreviated: true });
        case "weekdayLong":
          return fakerEN.date.weekday();
        case "monthShort":
          return fakerEN.date.month({ abbreviated: true });
        case "monthLong":
          return fakerEN.date.month();
        default:
          throw new Error(`Unknown date/time field: "${String(field)}".`);
      }
    }),
  );
}
