import RomanNumeral from "js-roman-numerals";
import { LoremIpsum } from "lorem-ipsum";
import classifyPoint from "robust-point-in-polygon";
import { v4 as uuidv4 } from "uuid";
import { Boundary, CONTINENT_BOUNDARIES, Continent } from "../continents";
import { TransformSettings, joinLines, splitLinesPreserveEmpty } from "../types";
import { NumeralSystem } from "./numbers";

const HEX_LOWER = "0123456789abcdef";
const HEX_UPPER = "0123456789ABCDEF";

export const CHAR_TABLES = {
  lowercase: "abcdefghijklmnopqrstuvwxyz",
  uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  letters: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ",
  alphanumeric: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789",
  ascii: "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ!\"#$%&'()*+,-./:;<=>?@[]^_`{|}~",
  decimal: "0123456789",
} as const;

export const STANDARD_SEQUENCES = {
  lowercaseLetters: Array.from("abcdefghijklmnopqrstuvwxyz"),
  uppercaseLetters: Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ"),
  lowercaseGreek: ["α", "β", "γ", "δ", "ε", "ζ", "η", "θ", "ι", "κ", "λ", "μ", "ν", "ξ", "ο", "π", "ρ", "σ", "τ", "υ", "φ", "χ", "ψ", "ω"],
  uppercaseGreek: ["Α", "Β", "Γ", "Δ", "Ε", "Ζ", "Η", "Θ", "Ι", "Κ", "Λ", "Μ", "Ν", "Ξ", "Ο", "Π", "Ρ", "Σ", "Τ", "Υ", "Φ", "Χ", "Ψ", "Ω"],
  natoPhonetic: [
    "Alfa", "Bravo", "Charlie", "Delta", "Echo", "Foxtrot", "Golf", "Hotel",
    "India", "Juliett", "Kilo", "Lima", "Mike", "November", "Oscar", "Papa",
    "Quebec", "Romeo", "Sierra", "Tango", "Uniform", "Victor", "Whiskey",
    "X-ray", "Yankee", "Zulu",
  ],
} as const;

const FAKE_FIRST_NAMES: Record<string, string[]> = {
  en: ["James", "Mary", "Robert", "Patricia", "John", "Jennifer", "Michael", "Linda", "David", "Elizabeth", "William", "Barbara", "Richard", "Susan", "Joseph", "Jessica", "Thomas", "Sarah", "Charles", "Karen"],
  de: ["Lukas", "Hannah", "Leon", "Mia", "Finn", "Emma", "Jonas", "Sofia", "Paul", "Emilia", "Noah", "Lina", "Elias", "Marie", "Felix", "Anna"],
  fr: ["Gabriel", "Emma", "Raphaël", "Jade", "Léo", "Louise", "Louis", "Alice", "Lucas", "Chloé", "Adam", "Lina", "Arthur", "Léa", "Hugo", "Manon"],
  es: ["Hugo", "Lucía", "Martín", "Sofía", "Lucas", "Martina", "Mateo", "María", "Leo", "Julia", "Daniel", "Paula", "Alejandro", "Valeria", "Pablo", "Emma"],
  it: ["Leonardo", "Sofia", "Francesco", "Giulia", "Alessandro", "Aurora", "Lorenzo", "Alice", "Mattia", "Ginevra", "Andrea", "Emma", "Gabriele", "Giorgia"],
  nl: ["Noah", "Emma", "Daan", "Julia", "Lucas", "Mila", "Levi", "Tess", "Sem", "Sophie", "Finn", "Zoë", "Milan", "Sara"],
  ru: ["Александр", "София", "Максим", "Анна", "Михаил", "Мария", "Артём", "Алиса", "Иван", "Ева", "Дмитрий", "Полина"],
  ja: ["蓮", "陽菜", "蒼", "結衣", "樹", "葵", "悠真", "凛", "大和", "紬", "湊", "さくら"],
};

const FAKE_LAST_NAMES: Record<string, string[]> = {
  en: ["Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez", "Martinez", "Hernandez", "Lopez", "Gonzalez", "Wilson", "Anderson", "Thomas", "Taylor", "Moore"],
  de: ["Müller", "Schmidt", "Schneider", "Fischer", "Weber", "Meyer", "Wagner", "Becker", "Schulz", "Hoffmann", "Schäfer", "Koch", "Bauer", "Richter"],
  fr: ["Martin", "Bernard", "Thomas", "Petit", "Robert", "Richard", "Durand", "Dubois", "Moreau", "Laurent", "Simon", "Michel", "Lefebvre", "Leroy"],
  es: ["García", "Rodríguez", "González", "Fernández", "López", "Martínez", "Sánchez", "Pérez", "Gómez", "Martín", "Jiménez", "Ruiz", "Hernández", "Díaz"],
  it: ["Rossi", "Russo", "Ferrari", "Esposito", "Bianchi", "Romano", "Colombo", "Ricci", "Marino", "Greco", "Bruno", "Gallo", "Conti", "De Luca"],
  nl: ["de Jong", "Jansen", "de Vries", "van den Berg", "van Dijk", "Bakker", "Janssen", "Visser", "Smit", "Meijer", "de Boer", "Mulder"],
  ru: ["Иванов", "Смирнов", "Кузнецов", "Попов", "Васильев", "Петров", "Соколов", "Михайлов", "Новиков", "Фёдоров"],
  ja: ["佐藤", "鈴木", "高橋", "田中", "伊藤", "渡辺", "山本", "中村", "小林", "加藤"],
};

export const FAKE_LOCALES = [
  { title: "English", value: "en" },
  { title: "German", value: "de" },
  { title: "French", value: "fr" },
  { title: "Spanish", value: "es" },
  { title: "Italian", value: "it" },
  { title: "Dutch", value: "nl" },
  { title: "Russian", value: "ru" },
  { title: "Japanese", value: "ja" },
];

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateFakeNames(
  kind: "firstName" | "lastName" | "fullName",
  locale: string,
  count: number,
): string {
  const n = Math.max(1, Math.min(1000, Math.floor(count || 1)));
  const firsts = FAKE_FIRST_NAMES[locale] ?? FAKE_FIRST_NAMES.en;
  const lasts = FAKE_LAST_NAMES[locale] ?? FAKE_LAST_NAMES.en;
  const items: string[] = [];
  for (let i = 0; i < n; i++) {
    if (kind === "firstName") {
      items.push(pickRandom(firsts));
    } else if (kind === "lastName") {
      items.push(pickRandom(lasts));
    } else {
      items.push(`${pickRandom(firsts)} ${pickRandom(lasts)}`);
    }
  }
  return joinLines(items);
}

export function generateRandomFromList(rawList: string, count: number): string {
  const items = rawList
    .split(",")
    .map((x) => x.trim())
    .filter((x) => x !== "");
  if (items.length === 0) {
    throw new Error("Please enter at least one comma-separated item.");
  }
  const n = Math.max(1, Math.min(1000, Math.floor(count || 1)));
  return joinLines(Array.from({ length: n }, () => pickRandom(items)));
}

export function generateRandomNumbersFromRange(
  numeralSystem: "decimal" | "hexadecimal",
  isFloatingPoint: boolean,
  rangeStart: number,
  rangeEnd: number,
  count: number,
  settings: TransformSettings,
): string {
  if (Number.isNaN(rangeStart) || Number.isNaN(rangeEnd)) {
    throw new Error("Range start and end must be valid numbers.");
  }
  const n = Math.max(1, Math.min(1000, Math.floor(count || 1)));
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    let val = Math.random() * (rangeEnd - rangeStart) + rangeStart;
    if (!isFloatingPoint) {
      val = Math.round(val);
    }
    if (numeralSystem === "hexadecimal") {
      let s = Math.trunc(val).toString(16);
      if (settings.insertUppercaseHexNumbers) {
        s = s.toLocaleUpperCase();
      }
      out.push(s);
    } else {
      out.push(val.toString());
    }
  }
  return joinLines(out);
}

export function generateRandomCharWords(
  table: string,
  minLength: number,
  maxLength: number,
  count: number,
): string {
  if (Number.isNaN(minLength) || Number.isNaN(maxLength) || minLength < 1) {
    throw new Error("Minimum and maximum length must be positive integers.");
  }
  if (maxLength < minLength) {
    throw new Error("Maximum length cannot be lower than minimum length.");
  }
  const n = Math.max(1, Math.min(1000, Math.floor(count || 1)));
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const len =
      maxLength === minLength
        ? minLength
        : Math.floor(Math.random() * (maxLength - minLength + 1)) + minLength;
    let word = "";
    for (let j = 0; j < len; j++) {
      word += table[Math.floor(Math.random() * table.length)];
    }
    out.push(word);
  }
  return joinLines(out);
}

export function getHexCharTable(settings: TransformSettings): string {
  return settings.insertUppercaseHexNumbers ? HEX_UPPER : HEX_LOWER;
}

export type GuidFormat = "withDash" | "noDash";

export function generateGuids(format: GuidFormat, count: number): string {
  const n = Math.max(1, Math.min(1000, Math.floor(count || 1)));
  return joinLines(
    Array.from({ length: n }, () => {
      const id = uuidv4();
      return format === "noDash" ? id.replace(/-/g, "") : id;
    }),
  );
}

export function generateRandomIps(type: "ipv4" | "ipv6", count: number): string {
  const n = Math.max(1, Math.min(1000, Math.floor(count || 1)));
  return joinLines(
    Array.from({ length: n }, () => {
      if (type === "ipv4") {
        return [1, 2, 3, 4].map(() => Math.floor(Math.random() * 256)).join(".");
      }
      const full = [1, 2, 3, 4, 5, 6, 7, 8]
        .map(() => {
          const part = [1, 2, 3, 4].map(() => HEX_LOWER[Math.floor(Math.random() * 16)]).join("");
          return part.replace(/^0+([1-9a-f]*[0-9a-f])$/, "$1");
        })
        .join(":");
      return full.replace(/(:?0:(?:0:){1,})/, "::");
    }),
  );
}

function getBoundingBox(boundaries: Boundary[]) {
  let minLat = 90;
  let maxLat = -90;
  let minLon = 180;
  let maxLon = -180;
  for (const boundary of boundaries) {
    for (const [lat, lon] of boundary) {
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      if (lon < minLon) minLon = lon;
      if (lon > maxLon) maxLon = lon;
    }
  }
  return { minLat, maxLat, minLon, maxLon };
}

export function generateRandomCoordinates(continent: Continent | undefined, count: number): string {
  const n = Math.max(1, Math.min(1000, Math.floor(count || 1)));
  const boundaries = continent ? CONTINENT_BOUNDARIES[continent] ?? [] : [];
  const bbox = boundaries.length > 0 ? getBoundingBox(boundaries) : null;

  return joinLines(
    Array.from({ length: n }, () => {
      let lat: number;
      let lon: number;
      if (bbox) {
        let attempts = 0;
        do {
          lat = Math.random() * (bbox.maxLat - bbox.minLat) + bbox.minLat;
          lon = Math.random() * (bbox.maxLon - bbox.minLon) + bbox.minLon;
          attempts++;
        } while (attempts < 1000 && !boundaries.find((b) => classifyPoint(b, [lat, lon]) !== 1));
      } else {
        lat = Math.random() * 180 - 90;
        lon = Math.random() * 360 - 180;
      }
      return `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
    }),
  );
}

export function generateLoremIpsum(
  kind: "sentence" | "paragraph",
  count: number,
  settings: TransformSettings,
): string {
  const n = Math.max(1, Math.min(100, Math.floor(count || 1)));
  const lorem = new LoremIpsum({
    wordsPerSentence: {
      min: settings.loremIpsumMinWordsPerSentence,
      max: settings.loremIpsumMaxWordsPerSentence,
    },
    sentencesPerParagraph: {
      min: settings.loremIpsumMinSentencesPerParagraph,
      max: settings.loremIpsumMaxSentencesPerParagraph,
    },
  });
  if (kind === "sentence") {
    return joinLines(Array.from({ length: n }, () => lorem.generateSentences(1)));
  }
  return Array.from({ length: n }, () => lorem.generateParagraphs(1)).join("\n\n");
}

export function insertFact(
  what:
    | "date"
    | "localDate"
    | "time"
    | "localTime"
    | "timestamp"
    | "localTimestamp"
    | "utcTimestamp"
    | "unixTimestamp",
  settings: TransformSettings,
): string {
  const locale = settings.customLocale || undefined;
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

export function generateNumberSequence(
  numeralSystem: NumeralSystem,
  start: number,
  increment: number,
  count: number,
  settings: TransformSettings,
): string {
  if (Number.isNaN(start)) {
    throw new Error("Starting number is not valid.");
  }
  if (Number.isNaN(increment) || increment === 0) {
    throw new Error("Increment must be a non-zero number.");
  }
  const n = Math.max(1, Math.min(1000, Math.floor(count || 10)));
  const items: string[] = [];
  let current = start;
  for (let i = 0; i < n; i++) {
    if (numeralSystem === "roman") {
      if (current < 1 || current > 3999) {
        items.push(current.toString());
      } else {
        items.push(new RomanNumeral(current).toString());
      }
    } else if (numeralSystem === "hexadecimal") {
      let s = Math.trunc(current).toString(16);
      if (settings.insertUppercaseHexNumbers) {
        s = s.toLocaleUpperCase();
      }
      items.push(s);
    } else {
      items.push(current.toString());
    }
    current += increment;
  }
  return joinLines(items);
}

export function insertLineNumbers(input: string, padWithZero: boolean): string {
  const lines = splitLinesPreserveEmpty(input);
  const padLen = lines.length.toString().length;
  return joinLines(
    lines.map((line, i) => {
      const num = (i + 1).toString();
      const prefix = padWithZero ? num.padStart(padLen, "0") : num;
      return `${prefix} ${line}`;
    }),
  );
}

export function getDayNames(locale: string | undefined, format: "long" | "short" | "narrow"): string[] {
  const formatter = new Intl.DateTimeFormat(locale || undefined, { weekday: format });
  // 2024-01-01 is a Monday
  return Array.from({ length: 7 }, (_, i) => formatter.format(new Date(Date.UTC(2024, 0, 1 + i))));
}

export function getMonthNames(locale: string | undefined, format: "long" | "short" | "narrow"): string[] {
  const formatter = new Intl.DateTimeFormat(locale || undefined, { month: format });
  return Array.from({ length: 12 }, (_, i) => formatter.format(new Date(Date.UTC(2024, i, 1))));
}

export function repeatSequence(items: readonly string[], count: number): string {
  const n = Math.max(1, Math.min(1000, Math.floor(count || items.length)));
  return joinLines(Array.from({ length: n }, (_, i) => items[i % items.length]));
}

export function spreadPaste(
  input: string,
  clipboard: string,
  options: { repeat: boolean; skipEmpty: boolean },
): string {
  const targetLines = splitLinesPreserveEmpty(input);
  const rawClipLines = splitLinesPreserveEmpty(clipboard);
  const clipLines = options.skipEmpty ? rawClipLines.filter((l) => l !== "") : rawClipLines;
  if (clipLines.length === 0) {
    return input;
  }
  return joinLines(
    targetLines.map((line, i) => {
      if (!options.repeat && i >= clipLines.length) {
        return line;
      }
      return clipLines[i % clipLines.length];
    }),
  );
}
