import RomanNumeral from "js-roman-numerals";
import { ExecutionResult, TransformSettings, joinLines, splitLinesPreserveEmpty } from "../../types";
import { DECIMAL_REGEX, NumberArithmetic, NumberBase, formatRadixBigInt, parseRadixBigInt } from "./shared";

export type { NumberBase };
export type SourceNumberBase = "auto" | NumberBase;

const STRICT_ROMAN_REGEX = /^(?=[IVXLCDM])M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/i;

function parseRomanBigInt(raw: string): bigint | null {
  if (!STRICT_ROMAN_REGEX.test(raw)) {
    return null;
  }
  const upper = raw.toUpperCase();
  try {
    // js-roman-numerals@1.1.0 rejects 3000..3999 strings ("MMM..."), so strip the leading 3000 when present.
    let value: number;
    if (upper.startsWith("MMM")) {
      const rest = upper.slice(3);
      value = rest.length === 0 ? 3000 : 3000 + new RomanNumeral(rest).toInt();
    } else {
      value = new RomanNumeral(upper).toInt();
    }
    if (!Number.isInteger(value) || value < 1 || value > 3999) {
      return null;
    }
    return BigInt(value);
  } catch {
    return null;
  }
}

function detectBase(raw: string): NumberBase | null {
  if (/^-?0x[0-9a-f]+$/i.test(raw)) {
    return "hex";
  }
  if (/^-?0b[01]+$/i.test(raw)) {
    return "bin";
  }
  if (/^-?0o[0-7]+$/i.test(raw)) {
    return "oct";
  }
  if (DECIMAL_REGEX.test(raw)) {
    return "dec";
  }
  if (STRICT_ROMAN_REGEX.test(raw)) {
    return "roman";
  }
  return null;
}

function formatBaseBigInt(
  num: bigint,
  target: NumberBase,
  arithmetic: NumberArithmetic | undefined,
  settings: TransformSettings,
): string | null {
  if (target === "roman") {
    const effective = arithmetic === undefined ? num : BigInt.asIntN(arithmetic, num);
    if (effective < 1n || effective > 3999n) {
      return null;
    }
    // js-roman-numerals@1.1.0 rejects 3999 with RangeError ("invalid range").
    if (effective === 3999n) {
      return "MMMCMXCIX";
    }
    return new RomanNumeral(Number(effective)).toString();
  }

  return formatRadixBigInt(num, target, arithmetic, settings);
}

export function convertNumberBase(
  input: string,
  options: {
    fromBase: SourceNumberBase;
    toBase: NumberBase;
    arithmetic?: NumberArithmetic;
    settings: TransformSettings;
  },
): ExecutionResult {
  const { fromBase, toBase, arithmetic, settings } = options;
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

    const effectiveFrom = fromBase === "auto" ? detectBase(trimmed) : fromBase;
    if (effectiveFrom === null) {
      hasInvalid = true;
      outputLines.push(originalLine);
      continue;
    }

    const parsed =
      effectiveFrom === "roman" ? parseRomanBigInt(trimmed) : parseRadixBigInt(trimmed, effectiveFrom, arithmetic);

    if (parsed === null) {
      hasInvalid = true;
      outputLines.push(originalLine);
      continue;
    }

    const formatted = formatBaseBigInt(parsed, toBase, arithmetic, settings);
    if (formatted === null) {
      hasInvalid = true;
      outputLines.push(originalLine);
      continue;
    }

    outputLines.push(formatted);
    hasValid = true;
  }

  if (hasInvalid && !hasValid) {
    throw new Error("Failed to parse any lines as valid numbers for the selected base.");
  }

  return {
    output: joinLines(outputLines),
    warning: hasInvalid ? "Some lines could not be converted and were left unchanged." : undefined,
  };
}
