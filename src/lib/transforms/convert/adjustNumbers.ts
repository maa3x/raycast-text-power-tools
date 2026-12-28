import { ExecutionResult, TransformSettings, joinLines, splitLinesPreserveEmpty } from "../../types";
import { NumberArithmetic, RadixBase, formatRadixBigInt, parseRadixBigInt } from "./shared";

export type AdjustBase = "decimal" | "hex";

const DECIMAL_TOKEN_REGEX = /(?:(?<=^|[\s,;:(=[{])-)?\d+/g;
const HEX_PREFIXED_TOKEN_REGEX = /(?:(?<=^|[\s,;:(=[{])-)?0x[0-9a-fA-F]+/gi;
const HEX_TOKEN_REGEX = /(?:(?<=^|[\s,;:(=[{])-)?(?<![a-zA-Z0-9_])[0-9a-fA-F]+(?![a-zA-Z0-9_=])/gi;

function parseOccurrence(raw: string | undefined): number | null {
  const trimmed = raw?.trim().toLowerCase() ?? "";
  if (trimmed === "" || trimmed === "all") {
    return null;
  }
  if (!/^\d+$/.test(trimmed)) {
    throw new Error('Occurrence must be "all" or a positive integer (1, 2, ...).');
  }
  const value = Number(trimmed);
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new Error('Occurrence must be "all" or a positive integer (1, 2, ...).');
  }
  return value;
}

export function adjustNumbers(
  input: string,
  options: {
    base: AdjustBase;
    increment: bigint;
    arithmetic?: NumberArithmetic;
    occurrence?: string;
    settings: TransformSettings;
  },
): ExecutionResult {
  const { base, increment, arithmetic, occurrence, settings } = options;
  if (increment === 0n) {
    throw new Error("Increment cannot be 0.");
  }

  const targetOccurrence = parseOccurrence(occurrence);
  const sourceBase: RadixBase = base === "hex" ? "hex" : "dec";

  if (targetOccurrence !== null) {
    const lines = splitLinesPreserveEmpty(input);
    let totalCount = 0;
    let replaced = false;

    const output = joinLines(
      lines.map((line) => {
        const regex =
          sourceBase === "hex"
            ? /\b0x[0-9a-f]+\b/i.test(line)
              ? new RegExp(HEX_PREFIXED_TOKEN_REGEX.source, "gi")
              : new RegExp(HEX_TOKEN_REGEX.source, "gi")
            : new RegExp(DECIMAL_TOKEN_REGEX.source, "g");
        let lineCount = 0;

        return line.replace(regex, (token) => {
          const hasHexPrefix = sourceBase === "hex" && /^-?0x/i.test(token);
          const parsed = parseRadixBigInt(token, sourceBase, arithmetic);
          if (parsed === null) {
            return token;
          }
          lineCount += 1;
          totalCount += 1;
          if (lineCount !== targetOccurrence) {
            return token;
          }
          replaced = true;
          const formatted = formatRadixBigInt(parsed + increment, sourceBase, arithmetic, settings);
          if (hasHexPrefix) {
            const prefix = token.startsWith("-") ? "-0x" : "0x";
            return `${prefix}${formatted}`;
          }
          return formatted;
        });
      }),
    );

    if (!replaced) {
      return {
        output: input,
        warning: `Occurrence ${targetOccurrence} not found in any line (${totalCount} number${totalCount === 1 ? "" : "s"} found); input left unchanged.`,
      };
    }
    return { output };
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
