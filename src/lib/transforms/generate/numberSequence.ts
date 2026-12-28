import RomanNumeral from "js-roman-numerals";
import { MAX_PAD_LENGTH, normalizeCount } from "../../params";
import { TransformSettings, joinLines } from "../../types";
import { NumeralSystem } from "../numbers";

function padMagnitude(value: string, isNegative: boolean, padWidth: number): string {
  if (padWidth <= 0) {
    return isNegative ? `-${value}` : value;
  }
  const padded = value.padStart(padWidth, "0");
  return isNegative ? `-${padded}` : padded;
}

export function generateNumberSequence(
  numeralSystem: NumeralSystem,
  start: bigint,
  increment: bigint,
  count: number,
  settings: TransformSettings,
  padWidth = 0,
): string {
  if (increment === 0n) {
    throw new Error("Increment must be a non-zero number.");
  }
  if (!Number.isInteger(padWidth) || padWidth < 0) {
    throw new Error("Pad width must be a non-negative integer.");
  }
  if (padWidth > MAX_PAD_LENGTH) {
    throw new Error(`Pad width cannot exceed ${MAX_PAD_LENGTH}.`);
  }
  const n = normalizeCount(count);
  const items: string[] = [];
  let current = start;
  for (let i = 0; i < n; i++) {
    if (numeralSystem === "roman") {
      if (current < 1n || current > 3999n) {
        const isNegative = current < 0n;
        const absStr = (isNegative ? -current : current).toString();
        items.push(padMagnitude(absStr, isNegative, padWidth));
      } else {
        items.push(new RomanNumeral(Number(current)).toString());
      }
    } else if (numeralSystem === "hexadecimal") {
      const isNegative = current < 0n;
      let s = (isNegative ? -current : current).toString(16);
      if (settings.insertUppercaseHexNumbers) {
        s = s.toLocaleUpperCase();
      }
      items.push(padMagnitude(s, isNegative, padWidth));
    } else {
      const isNegative = current < 0n;
      const absStr = (isNegative ? -current : current).toString();
      items.push(padMagnitude(absStr, isNegative, padWidth));
    }
    current += increment;
  }
  return joinLines(items);
}
