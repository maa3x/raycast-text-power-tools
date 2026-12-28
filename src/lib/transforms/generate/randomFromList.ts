import { normalizeCount } from "../../params";
import { joinLines } from "../../types";

export type ListDelimiter = "comma" | "line";

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateRandomFromList(rawList: string, count: number, delimiter: ListDelimiter = "comma"): string {
  const items = (delimiter === "line" ? rawList.split(/\r?\n/) : rawList.split(","))
    .map((x) => x.trim())
    .filter((x) => x !== "");
  if (items.length === 0) {
    throw new Error(
      delimiter === "line"
        ? "Please enter at least one non-empty line."
        : "Please enter at least one comma-separated item.",
    );
  }
  const n = normalizeCount(count);
  return joinLines(Array.from({ length: n }, () => pickRandom(items)));
}
