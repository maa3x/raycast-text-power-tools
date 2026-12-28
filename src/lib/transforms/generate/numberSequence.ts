import RomanNumeral from "js-roman-numerals";
import { normalizeCount } from "../../params";
import { TransformSettings, joinLines } from "../../types";
import { NumeralSystem } from "../numbers";

export function generateNumberSequence(
  numeralSystem: NumeralSystem,
  start: bigint,
  increment: bigint,
  count: number,
  settings: TransformSettings,
): string {
  if (increment === 0n) {
    throw new Error("Increment must be a non-zero number.");
  }
  const n = normalizeCount(count);
  const items: string[] = [];
  let current = start;
  for (let i = 0; i < n; i++) {
    if (numeralSystem === "roman") {
      if (current < 1n || current > 3999n) {
        items.push(current.toString());
      } else {
        items.push(new RomanNumeral(Number(current)).toString());
      }
    } else if (numeralSystem === "hexadecimal") {
      let s = current.toString(16);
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
