import { faker as fakerDE } from "@faker-js/faker/locale/de";
import { faker as fakerEN } from "@faker-js/faker/locale/en";
import { faker as fakerES } from "@faker-js/faker/locale/es";
import { faker as fakerFR } from "@faker-js/faker/locale/fr";
import { faker as fakerIT } from "@faker-js/faker/locale/it";
import { faker as fakerJA } from "@faker-js/faker/locale/ja";
import { faker as fakerNL } from "@faker-js/faker/locale/nl";
import { faker as fakerRU } from "@faker-js/faker/locale/ru";
import { normalizeCount } from "../../params";
import { joinLines } from "../../types";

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
