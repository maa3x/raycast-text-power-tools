import { normalizeCount } from "../../params";
import { joinLines } from "../../types";

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateRandomFromList(rawList: string, count: number): string {
  const items = rawList
    .split(",")
    .map((x) => x.trim())
    .filter((x) => x !== "");
  if (items.length === 0) {
    throw new Error("Please enter at least one comma-separated item.");
  }
  const n = normalizeCount(count);
  return joinLines(Array.from({ length: n }, () => pickRandom(items)));
}
