import { ExecutionResult, TransformSettings, joinLines, splitLinesPreserveEmpty } from "../../types";
import { NumberArithmetic, RadixBase, formatRadixBigInt, parseRadixBigInt } from "./shared";

export type AdjustBase = "decimal" | "hex";

export function adjustNumbers(
  input: string,
  options: {
    base: AdjustBase;
    increment: bigint;
    arithmetic?: NumberArithmetic;
    settings: TransformSettings;
  },
): ExecutionResult {
  const { base, increment, arithmetic, settings } = options;
  if (increment === 0n) {
    throw new Error("Increment cannot be 0.");
  }

  const lines = splitLinesPreserveEmpty(input);
  const outputLines: string[] = [];
  let hasValid = false;
  let hasInvalid = false;

  for (const originalLine of lines) {
    const trimmed = originalLine.trim();
    if (trimmed.length === 0) {
      outputLines.push(originalLine);
      continue;
    }

    const sourceBase: RadixBase = base === "hex" ? "hex" : "dec";
    const parsed = parseRadixBigInt(trimmed, sourceBase, arithmetic);
    if (parsed === null) {
      hasInvalid = true;
      outputLines.push(originalLine);
      continue;
    }

    const formatted = formatRadixBigInt(parsed + increment, sourceBase, arithmetic, settings);
    outputLines.push(formatted);
    hasValid = true;
  }

  if (hasInvalid && !hasValid) {
    throw new Error("Failed to parse any lines as numbers.");
  }

  return {
    output: joinLines(outputLines),
    warning: hasInvalid ? "Some lines could not be parsed as numbers and were left unchanged." : undefined,
  };
}
