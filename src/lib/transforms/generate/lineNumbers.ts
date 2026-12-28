import { joinLines, splitLinesPreserveEmpty } from "../../types";

export function insertLineNumbers(input: string, padWithZero: boolean, start = 1, step = 1): string {
  if (!Number.isSafeInteger(start)) {
    throw new Error("Start must be a valid integer.");
  }
  if (!Number.isSafeInteger(step)) {
    throw new Error("Step must be a valid integer.");
  }
  const lines = splitLinesPreserveEmpty(input);
  const numbers = lines.map((_, i) => start + i * step);
  const maxAbsWidth = numbers.reduce((max, n) => {
    const len = Math.abs(n).toString().length;
    return len > max ? len : max;
  }, 1);
  return joinLines(
    lines.map((line, i) => {
      const num = numbers[i];
      const prefix = padWithZero
        ? num < 0
          ? `-${Math.abs(num).toString().padStart(maxAbsWidth, "0")}`
          : num.toString().padStart(maxAbsWidth, "0")
        : num.toString();
      return `${prefix} ${line}`;
    }),
  );
}
