import { faker as fakerDE } from "@faker-js/faker/locale/de";
import { faker as fakerEN } from "@faker-js/faker/locale/en";
import { faker as fakerES } from "@faker-js/faker/locale/es";
import { faker as fakerFR } from "@faker-js/faker/locale/fr";
import { faker as fakerIT } from "@faker-js/faker/locale/it";
import { faker as fakerJA } from "@faker-js/faker/locale/ja";
import { faker as fakerNL } from "@faker-js/faker/locale/nl";
import { faker as fakerRU } from "@faker-js/faker/locale/ru";
import { Continent } from "../continents";
import { normalizeCount } from "../params";
import { TransformSettings, joinLines } from "../types";
import { generateRandomCoordinates } from "./generateCoordinates";
import { generateLoremIpsum } from "./generateLorem";

const FAKERS = {
  en: fakerEN,
  de: fakerDE,
  fr: fakerFR,
  es: fakerES,
  it: fakerIT,
  nl: fakerNL,
  ru: fakerRU,
  ja: fakerJA,
} as const;

export type FakeLocale = keyof typeof FAKERS;

export const FAKE_LOCALE_OPTIONS: Array<{ title: string; value: FakeLocale }> = [
  { title: "English", value: "en" },
  { title: "German", value: "de" },
  { title: "French", value: "fr" },
  { title: "Spanish", value: "es" },
  { title: "Italian", value: "it" },
  { title: "Dutch", value: "nl" },
  { title: "Russian", value: "ru" },
  { title: "Japanese", value: "ja" },
];

export type FakePersonField = "fullName" | "firstName" | "middleName" | "lastName" | "title";
export type FakeGender = "any" | "male" | "female";

export type FakeLocationField =
  | "continent"
  | "country"
  | "countryCode"
  | "state"
  | "city"
  | "district"
  | "address"
  | "zipCode"
  | "phoneNumber"
  | "coordinatesGlobal"
  | "coordinatesAfrica"
  | "coordinatesAsia"
  | "coordinatesEurope"
  | "coordinatesNorthAmerica"
  | "coordinatesSouthAmerica";

export type FakeInternetField = "ipv4" | "ipv6" | "domain" | "email" | "username" | "filepath" | "url";

export type FakeDateTimeField =
  "date" | "time12" | "time24" | "timezone" | "weekdayShort" | "weekdayLong" | "monthShort" | "monthLong" | "calendar";

export type FakeThingsTextField =
  "color" | "food" | "animal" | "word" | "sentence" | "paragraph" | "loremSentence" | "loremParagraph";

const COORDINATE_FIELD_TO_CONTINENT: Partial<Record<FakeLocationField, Continent | undefined>> = {
  coordinatesGlobal: undefined,
  coordinatesAfrica: "Africa",
  coordinatesAsia: "Asia",
  coordinatesEurope: "Europe",
  coordinatesNorthAmerica: "NorthAmerica",
  coordinatesSouthAmerica: "SouthAmerica",
};

const TIME12_FORMATTER = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  second: "2-digit",
  hour12: true,
  timeZone: "UTC",
});

const MONTH_NAME_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "long",
  timeZone: "UTC",
});

function formatAsciiCalendar(date: Date): string {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const monthName = MONTH_NAME_FORMATTER.format(new Date(Date.UTC(year, month, 1)));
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

export function generateFakePerson(field: FakePersonField, gender: FakeGender, count: number, locale: string): string {
  const n = normalizeCount(count);
  const f = FAKERS[locale as FakeLocale] ?? fakerEN;
  const sex = gender === "male" || gender === "female" ? gender : undefined;

  return joinLines(
    Array.from({ length: n }, () => {
      switch (field) {
        case "fullName":
          return f.person.fullName(sex ? { sex } : undefined);
        case "firstName":
          return f.person.firstName(sex);
        case "middleName":
          return f.person.middleName(sex);
        case "lastName":
          return f.person.lastName(sex);
        case "title":
          try {
            return f.person.prefix(sex);
          } catch {
            // Some locales (e.g. ru) lack person.prefix definitions in Faker v10.
            return fakerEN.person.prefix(sex);
          }
        default:
          throw new Error(`Unknown person field: "${String(field)}".`);
      }
    }),
  );
}

export function generateFakeLocation(field: FakeLocationField, count: number): string {
  if (field in COORDINATE_FIELD_TO_CONTINENT) {
    return generateRandomCoordinates(COORDINATE_FIELD_TO_CONTINENT[field], count);
  }
  const n = normalizeCount(count);
  return joinLines(
    Array.from({ length: n }, () => {
      switch (field) {
        case "continent":
          return fakerEN.location.continent();
        case "country":
          return fakerEN.location.country();
        case "countryCode":
          return fakerEN.location.countryCode();
        case "state":
          return fakerEN.location.state();
        case "city":
          return fakerEN.location.city();
        case "district":
          return fakerEN.location.county();
        case "address":
          return fakerEN.location.streetAddress();
        case "zipCode":
          return fakerEN.location.zipCode();
        case "phoneNumber":
          return fakerEN.phone.number();
        default:
          throw new Error(`Unknown location field: "${String(field)}".`);
      }
    }),
  );
}

export function generateFakeInternet(field: FakeInternetField, count: number): string {
  const n = normalizeCount(count);
  return joinLines(
    Array.from({ length: n }, () => {
      switch (field) {
        case "ipv4":
          return fakerEN.internet.ipv4();
        case "ipv6":
          return fakerEN.internet.ipv6();
        case "domain":
          return fakerEN.internet.domainName();
        case "email":
          return fakerEN.internet.email();
        case "username":
          return fakerEN.internet.username();
        case "filepath":
          return fakerEN.system.filePath();
        case "url":
          return fakerEN.internet.url();
        default:
          throw new Error(`Unknown internet field: "${String(field)}".`);
      }
    }),
  );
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
          return TIME12_FORMATTER.format(fakerEN.date.anytime());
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

export function generateFakeThingsText(field: FakeThingsTextField, count: number, settings: TransformSettings): string {
  if (field === "loremSentence") {
    return generateLoremIpsum("sentence", count, settings);
  }
  if (field === "loremParagraph") {
    return generateLoremIpsum("paragraph", count, settings);
  }
  const n = normalizeCount(count);
  if (field === "paragraph") {
    return Array.from({ length: n }, () => fakerEN.lorem.paragraph()).join("\n\n");
  }
  return joinLines(
    Array.from({ length: n }, () => {
      switch (field) {
        case "color":
          return fakerEN.color.human();
        case "food":
          return fakerEN.food.dish();
        case "animal":
          return fakerEN.animal.type();
        case "word":
          return fakerEN.word.sample();
        case "sentence":
          return fakerEN.lorem.sentence();
        default:
          throw new Error(`Unknown things/text field: "${String(field)}".`);
      }
    }),
  );
}
