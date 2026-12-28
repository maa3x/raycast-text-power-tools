import { randomInt } from "node:crypto";
import { MAX_RANDOM_STRING_LENGTH, normalizeCount } from "../../params";
import { TransformSettings, joinLines } from "../../types";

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

export function getHexCharTable(settings: TransformSettings): string {
  return settings.insertUppercaseHexNumbers ? HEX_UPPER : HEX_LOWER;
}

export function generateRandomCharWords(table: string, minLength: number, maxLength: number, count: number): string {
  if (table.length === 0) {
    throw new Error("Character table cannot be empty.");
  }
  if (!Number.isInteger(minLength) || !Number.isInteger(maxLength) || minLength < 1) {
    throw new Error("Minimum and maximum length must be positive integers.");
  }
  if (maxLength < minLength) {
    throw new Error("Maximum length cannot be lower than minimum length.");
  }
  if (maxLength > MAX_RANDOM_STRING_LENGTH) {
    throw new Error(`Length cannot exceed ${MAX_RANDOM_STRING_LENGTH}.`);
  }
  const n = normalizeCount(count);
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const len = maxLength === minLength ? minLength : randomInt(minLength, maxLength + 1);
    const word = Array.from({ length: len }, () => table[randomInt(0, table.length)]).join("");
    out.push(word);
  }
  return joinLines(out);
}
