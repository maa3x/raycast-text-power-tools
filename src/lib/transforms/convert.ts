import RomanNumeral from "js-roman-numerals";
import { normalizeLocale } from "../text";
import { ExecutionResult, TransformSettings, joinLines, splitLinesPreserveEmpty } from "../types";

export type NumberArithmetic = 8 | 16 | 32 | 64;
export type ArithmeticMode = "arbitrary" | "8" | "16" | "32" | "64";
export type NumberBase = "dec" | "hex" | "oct" | "bin" | "roman";
export type SourceNumberBase = "auto" | NumberBase;
export type AdjustBase = "decimal" | "hex";
export type RoundMode = "round" | "floor" | "ceil" | "trunc" | "fixed";
export type ScientificDirection = "toDecimal" | "toScientific";
export type DateTimeTarget = "iso" | "datetime" | "unixSeconds" | "unixMs" | "utc" | "local";
export type ColorTarget = "hex6" | "hex8" | "hex3" | "hex4" | "rgb" | "rgba" | "hsl" | "hsla";
export type IndentationMode = "tabsToSpaces" | "spacesToTabs" | "reindent";
export type LineEndingTarget = "lf" | "crlf" | "cr";
export type EncodingMode =
  | "toUtf8Hex"
  | "fromUtf8Hex"
  | "toUtf16LeHex"
  | "fromUtf16LeHex"
  | "toUtf16BeHex"
  | "fromUtf16BeHex"
  | "toBinaryBytes"
  | "fromBinaryBytes"
  | "toDecimalBytes"
  | "fromDecimalBytes"
  | "toLatin1Hex"
  | "fromLatin1Hex"
  | "fixMojibakeLatin1ToUtf8"
  | "fixMojibakeUtf8ToLatin1";

type ArithmeticRange = { min: bigint; max: bigint };

const UNSIGNED_RANGES: Record<NumberArithmetic, ArithmeticRange> = {
  8: { min: 0n, max: 255n },
  16: { min: 0n, max: 65_535n },
  32: { min: 0n, max: 4_294_967_295n },
  64: { min: 0n, max: 18_446_744_073_709_551_615n },
};

const SIGNED_RANGES: Record<NumberArithmetic, ArithmeticRange> = {
  8: { min: -128n, max: 127n },
  16: { min: -32_768n, max: 32_767n },
  32: { min: -2_147_483_648n, max: 2_147_483_647n },
  64: { min: -9_223_372_036_854_775_808n, max: 9_223_372_036_854_775_807n },
};

const DECIMAL_REGEX = /^-?\d+$/;
const SIGNED_HEX_REGEX = /^-?(?:0x)?[0-9a-f]+$/i;
const UNSIGNED_HEX_REGEX = /^(?:0x)?[0-9a-f]+$/i;
const SIGNED_OCT_REGEX = /^-?(?:0o)?[0-7]+$/i;
const UNSIGNED_OCT_REGEX = /^(?:0o)?[0-7]+$/i;
const SIGNED_BIN_REGEX = /^-?(?:0b)?[01]+$/i;
const UNSIGNED_BIN_REGEX = /^(?:0b)?[01]+$/i;
const STRICT_ROMAN_REGEX = /^(?=[IVXLCDM])M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/i;

const MAX_EXPONENT = 100_000;

function checkRange(value: bigint, range: ArithmeticRange): bigint | null {
  return value >= range.min && value <= range.max ? value : null;
}

function parseRadixBigInt(
  raw: string,
  base: "dec" | "hex" | "oct" | "bin",
  arithmetic?: NumberArithmetic,
): bigint | null {
  try {
    if (base === "dec") {
      if (!DECIMAL_REGEX.test(raw)) {
        return null;
      }
      const num = BigInt(raw);
      return arithmetic === undefined ? num : checkRange(num, SIGNED_RANGES[arithmetic]);
    }

    const prefix = base === "hex" ? "0x" : base === "oct" ? "0o" : "0b";
    const regex =
      base === "hex"
        ? arithmetic === undefined
          ? SIGNED_HEX_REGEX
          : UNSIGNED_HEX_REGEX
        : base === "oct"
          ? arithmetic === undefined
            ? SIGNED_OCT_REGEX
            : UNSIGNED_OCT_REGEX
          : arithmetic === undefined
            ? SIGNED_BIN_REGEX
            : UNSIGNED_BIN_REGEX;

    if (!regex.test(raw)) {
      return null;
    }

    const isNegative = raw.startsWith("-");
    const digits = (isNegative ? raw.slice(1) : raw).replace(/^0[xob]/i, "");
    const magnitude = BigInt(`${prefix}${digits}`);
    const num = isNegative ? -magnitude : magnitude;
    return arithmetic === undefined ? num : checkRange(num, UNSIGNED_RANGES[arithmetic]);
  } catch {
    return null;
  }
}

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

  if (target === "dec") {
    const effective = arithmetic === undefined ? num : BigInt.asIntN(arithmetic, num);
    return effective.toString(10);
  }

  const effective = arithmetic === undefined ? num : BigInt.asUintN(arithmetic, num);
  const radix = target === "hex" ? 16 : target === "oct" ? 8 : 2;
  let formatted = effective.toString(radix);
  if (target === "hex" && settings.insertUppercaseHexNumbers) {
    formatted = formatted.toUpperCase();
  }
  return formatted;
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

    const sourceBase: NumberBase = base === "hex" ? "hex" : "dec";
    const parsed = parseRadixBigInt(trimmed, sourceBase, arithmetic);
    if (parsed === null) {
      hasInvalid = true;
      outputLines.push(originalLine);
      continue;
    }

    const formatted = formatBaseBigInt(parsed + increment, sourceBase, arithmetic, settings);
    if (formatted === null) {
      hasInvalid = true;
      outputLines.push(originalLine);
      continue;
    }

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

function formatRoundedNumber(value: number, decimals: number, mode: RoundMode): string {
  if (!Number.isFinite(value)) {
    return String(value);
  }
  const normalized = Object.is(value, -0) ? 0 : value;

  if (mode === "fixed") {
    const fixed = normalized.toFixed(decimals);
    return Number(fixed) === 0 ? (0).toFixed(decimals) : fixed;
  }

  const scaled = Number(`${normalized}e${decimals}`);
  let roundedScaled: number;
  if (Number.isFinite(scaled)) {
    switch (mode) {
      case "floor":
        roundedScaled = Math.floor(scaled);
        break;
      case "ceil":
        roundedScaled = Math.ceil(scaled);
        break;
      case "trunc":
        roundedScaled = Math.trunc(scaled);
        break;
      case "round":
      default:
        roundedScaled = Math.round(scaled);
        break;
    }
  } else {
    const factor = 10 ** decimals;
    const alt = normalized * factor;
    switch (mode) {
      case "floor":
        roundedScaled = Math.floor(alt);
        break;
      case "ceil":
        roundedScaled = Math.ceil(alt);
        break;
      case "trunc":
        roundedScaled = Math.trunc(alt);
        break;
      case "round":
      default:
        roundedScaled = Math.round(alt);
        break;
    }
  }

  const result = decimals === 0 ? roundedScaled : Number(`${roundedScaled}e-${decimals}`);
  const clean = Object.is(result, -0) || result === 0 ? 0 : result;
  if (decimals === 0) {
    return clean.toString(10);
  }
  if (Math.abs(clean) >= 1e21) {
    return clean.toString(10);
  }
  return clean
    .toFixed(decimals)
    .replace(/(\.\d*?[1-9])0+$/, "$1")
    .replace(/\.0+$/, "");
}

const FLOAT_TOKEN_REGEX = /(?<![\w.])(?:(?<![\w.)])-)?\d+(?:\.\d+)?(?![\w.])/g;

export function roundFloats(input: string, decimals: number, mode: RoundMode): ExecutionResult {
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 100) {
    throw new Error("Decimals must be an integer between 0 and 100.");
  }
  const output = input.replace(FLOAT_TOKEN_REGEX, (token) => {
    const value = Number(token);
    if (!Number.isFinite(value)) {
      return token;
    }
    return formatRoundedNumber(value, decimals, mode);
  });
  return { output };
}

function roundDigitString(digits: string, precision: number): { digits: string; carry: boolean } {
  if (digits.length <= precision) {
    return { digits, carry: false };
  }
  const kept = digits.slice(0, precision).split("").map(Number);
  const nextDigit = Number(digits[precision]);
  let carry = nextDigit >= 5;
  for (let i = kept.length - 1; i >= 0 && carry; i--) {
    const sum = kept[i] + 1;
    if (sum === 10) {
      kept[i] = 0;
    } else {
      kept[i] = sum;
      carry = false;
    }
  }
  if (carry) {
    return { digits: `1${"0".repeat(precision - 1)}`, carry: true };
  }
  return { digits: kept.join(""), carry: false };
}

function parseDecimalComponents(token: string): {
  sign: string;
  digits: string;
  exponent: number;
  isZero: boolean;
} | null {
  const match = /^([+-]?)(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/.exec(token);
  if (!match) {
    return null;
  }
  const sign = match[1] === "-" ? "-" : "";
  const intPart = match[2];
  const fracPart = match[3] ?? "";
  const expPart = match[4] ? Number(match[4]) : 0;
  if (!Number.isSafeInteger(expPart) || Math.abs(expPart) > MAX_EXPONENT) {
    throw new Error(`Exponent out of supported range (±${MAX_EXPONENT}).`);
  }

  const combined = intPart + fracPart;
  const firstNonZero = combined.search(/[1-9]/);
  if (firstNonZero === -1) {
    return { sign: "", digits: "0", exponent: 0, isZero: true };
  }

  const stripped = combined.slice(firstNonZero);
  const decimalPosition = intPart.length + expPart - firstNonZero;
  return { sign, digits: stripped, exponent: decimalPosition, isZero: false };
}

function scientificToDecimalString(token: string, precision?: number): string {
  const parsed = parseDecimalComponents(token);
  if (!parsed) {
    return token;
  }
  if (parsed.isZero) {
    return "0";
  }

  let { digits, exponent: dotPos } = parsed;
  if (precision !== undefined) {
    const rounded = roundDigitString(digits, precision);
    digits = rounded.digits;
    if (rounded.carry) {
      dotPos += 1;
    }
  }

  if (Math.abs(dotPos) > MAX_EXPONENT) {
    throw new Error(`Expanded decimal exceeds maximum length (${MAX_EXPONENT} digits).`);
  }

  let result: string;
  if (dotPos <= 0) {
    result = `0.${"0".repeat(-dotPos)}${digits}`.replace(/\.?0+$/, "");
  } else if (dotPos >= digits.length) {
    result = `${digits}${"0".repeat(dotPos - digits.length)}`;
  } else {
    result = `${digits.slice(0, dotPos)}.${digits.slice(dotPos)}`.replace(/\.?0+$/, "");
  }

  return `${parsed.sign}${result}`;
}

function decimalToScientificString(token: string, precision?: number): string {
  const parsed = parseDecimalComponents(token);
  if (!parsed) {
    return token;
  }
  if (parsed.isZero) {
    if (precision !== undefined && precision > 1) {
      return `0.${"0".repeat(precision - 1)}e+0`;
    }
    return "0e+0";
  }

  let { digits } = parsed;
  let sciExp = parsed.exponent - 1;

  if (precision !== undefined) {
    const rounded = roundDigitString(digits, precision);
    digits = rounded.digits.padEnd(precision, "0");
    if (rounded.carry) {
      sciExp += 1;
    }
  } else {
    digits = digits.replace(/0+$/, "");
  }

  const mantissa = digits.length > 1 ? `${digits[0]}.${digits.slice(1)}` : digits;
  const expSign = sciExp >= 0 ? "+" : "";
  return `${parsed.sign}${mantissa}e${expSign}${sciExp}`;
}

const SCIENTIFIC_TOKEN_REGEX = /(?<![\w.])(?:(?<![\w.)])[+-])?\d+(?:\.\d+)?[eE][+-]?\d+(?![\w.])/g;
const DECIMAL_OR_SCI_TOKEN_REGEX = /(?<![\w.])(?:(?<![\w.)])[+-])?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?(?![\w.])/g;

export function convertScientific(input: string, direction: ScientificDirection, precision?: number): ExecutionResult {
  if (precision !== undefined && (!Number.isInteger(precision) || precision < 1 || precision > 100)) {
    throw new Error("Precision must be an integer between 1 and 100.");
  }

  const output =
    direction === "toDecimal"
      ? input.replace(SCIENTIFIC_TOKEN_REGEX, (token) => scientificToDecimalString(token, precision))
      : input.replace(DECIMAL_OR_SCI_TOKEN_REGEX, (token) => decimalToScientificString(token, precision));

  return { output };
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function parseDateLine(raw: string): Date | null {
  if (/^-?\d{10}$/.test(raw)) {
    const date = new Date(Number(raw) * 1000);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  if (/^-?\d{10}\.\d{1,6}$/.test(raw)) {
    const date = new Date(Math.round(Number(raw) * 1000));
    return Number.isNaN(date.getTime()) ? null : date;
  }
  if (/^-?\d{13}$/.test(raw)) {
    const date = new Date(Number(raw));
    return Number.isNaN(date.getTime()) ? null : date;
  }

  // Treat bare "YYYY-MM-DD HH:mm:ss" strings without a timezone suffix as UTC for deterministic round-trips.
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(raw) ? `${raw.replace(" ", "T")}Z` : raw;
  const timestamp = Date.parse(normalized);
  if (Number.isNaN(timestamp)) {
    return null;
  }
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDateLine(date: Date, target: DateTimeTarget, settings: TransformSettings): string {
  switch (target) {
    case "iso":
      return date.toISOString();
    case "datetime":
      return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())} ${pad2(
        date.getUTCHours(),
      )}:${pad2(date.getUTCMinutes())}:${pad2(date.getUTCSeconds())}`;
    case "unixSeconds":
      return Math.floor(date.getTime() / 1000).toString();
    case "unixMs":
      return date.getTime().toString();
    case "utc":
      return date.toUTCString();
    case "local": {
      const locale = normalizeLocale(settings.customLocale);
      try {
        return new Intl.DateTimeFormat(locale, {
          dateStyle: "medium",
          timeStyle: "medium",
        }).format(date);
      } catch {
        return date.toLocaleString();
      }
    }
  }
}

/**
 * Converts dates/timestamps line-by-line.
 * Note: `datetime` outputs and parses bare `YYYY-MM-DD HH:mm:ss` strings as UTC for deterministic round-trips.
 */
export function convertDateTime(input: string, target: DateTimeTarget, settings: TransformSettings): ExecutionResult {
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

    const parsed = parseDateLine(trimmed);
    if (!parsed) {
      hasInvalid = true;
      outputLines.push(originalLine);
      continue;
    }

    outputLines.push(formatDateLine(parsed, target, settings));
    hasValid = true;
  }

  if (hasInvalid && !hasValid) {
    throw new Error("Failed to parse any lines as valid dates or timestamps.");
  }

  return {
    output: joinLines(outputLines),
    warning: hasInvalid ? "Some lines could not be parsed as dates and were left unchanged." : undefined,
  };
}

interface RgbaColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function parseRgbChannel(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed.endsWith("%")) {
    const pct = Number(trimmed.slice(0, -1));
    return Number.isFinite(pct) ? clamp((pct / 100) * 255, 0, 255) : null;
  }
  const num = Number(trimmed);
  return Number.isFinite(num) ? clamp(num, 0, 255) : null;
}

function parseAlpha(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed.endsWith("%")) {
    const pct = Number(trimmed.slice(0, -1));
    return Number.isFinite(pct) ? clamp(pct / 100, 0, 1) : null;
  }
  const num = Number(trimmed);
  return Number.isFinite(num) ? clamp(num, 0, 1) : null;
}

function parseHueDegrees(raw: string): number | null {
  const match = /^([+-]?\d*\.?\d+)(deg|rad|grad|turn)?$/i.exec(raw.trim());
  if (!match) {
    return null;
  }
  const value = Number(match[1]);
  if (!Number.isFinite(value)) {
    return null;
  }
  const unit = (match[2] ?? "deg").toLowerCase();
  let degrees: number;
  switch (unit) {
    case "rad":
      degrees = (value * 180) / Math.PI;
      break;
    case "grad":
      degrees = value * 0.9;
      break;
    case "turn":
      degrees = value * 360;
      break;
    default:
      degrees = value;
      break;
  }
  return ((degrees % 360) + 360) % 360;
}

function parsePercent01(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed.endsWith("%")) {
    return null;
  }
  const pct = Number(trimmed.slice(0, -1));
  return Number.isFinite(pct) ? clamp(pct / 100, 0, 1) : null;
}

function hslToRgba(h: number, s: number, l: number, a: number): RgbaColor {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hPrime = h / 60;
  const x = c * (1 - Math.abs((hPrime % 2) - 1));
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (hPrime >= 0 && hPrime < 1) {
    [r1, g1, b1] = [c, x, 0];
  } else if (hPrime >= 1 && hPrime < 2) {
    [r1, g1, b1] = [x, c, 0];
  } else if (hPrime >= 2 && hPrime < 3) {
    [r1, g1, b1] = [0, c, x];
  } else if (hPrime >= 3 && hPrime < 4) {
    [r1, g1, b1] = [0, x, c];
  } else if (hPrime >= 4 && hPrime < 5) {
    [r1, g1, b1] = [x, 0, c];
  } else {
    [r1, g1, b1] = [c, 0, x];
  }
  const m = l - c / 2;
  return {
    r: (r1 + m) * 255,
    g: (g1 + m) * 255,
    b: (b1 + m) * 255,
    a,
  };
}

function rgbaToHsl(color: RgbaColor): { h: number; s: number; l: number; a: number } {
  const r = clamp(Math.round(color.r), 0, 255) / 255;
  const g = clamp(Math.round(color.g), 0, 255) / 255;
  const b = clamp(Math.round(color.b), 0, 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (delta !== 0) {
    s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
    switch (max) {
      case r:
        h = ((g - b) / delta + (g < b ? 6 : 0)) * 60;
        break;
      case g:
        h = ((b - r) / delta + 2) * 60;
        break;
      case b:
        h = ((r - g) / delta + 4) * 60;
        break;
    }
  }
  return { h, s: s * 100, l: l * 100, a: color.a };
}

function splitFuncArgs(body: string): { parts: string[]; alpha?: string } | null {
  const trimmed = body.trim();
  if (trimmed.includes(",")) {
    const commaParts = trimmed.split(",").map((s) => s.trim());
    if (commaParts.length === 3) {
      return { parts: commaParts };
    }
    if (commaParts.length === 4) {
      return { parts: commaParts.slice(0, 3), alpha: commaParts[3] };
    }
    return null;
  }

  const slashSplit = trimmed.split("/");
  if (slashSplit.length > 2) {
    return null;
  }
  const channels = slashSplit[0].trim().split(/\s+/).filter(Boolean);
  if (channels.length !== 3) {
    return null;
  }
  const alpha = slashSplit.length === 2 ? slashSplit[1].trim() : undefined;
  if (slashSplit.length === 2 && !alpha) {
    return null;
  }
  return { parts: channels, alpha };
}

function parseColorToken(token: string): RgbaColor | null {
  if (token.startsWith("#")) {
    const hex = token.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      const r = parseInt(hex[0] + hex[0], 16);
      const g = parseInt(hex[1] + hex[1], 16);
      const b = parseInt(hex[2] + hex[2], 16);
      const a = hex.length === 4 ? parseInt(hex[3] + hex[3], 16) / 255 : 1;
      return { r, g, b, a };
    }
    if (hex.length === 6 || hex.length === 8) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
      return { r, g, b, a };
    }
    return null;
  }

  const fnMatch = /^(rgba?|hsla?)\(([^)]+)\)$/i.exec(token);
  if (!fnMatch) {
    return null;
  }
  const fnName = fnMatch[1].toLowerCase();
  const parsedArgs = splitFuncArgs(fnMatch[2]);
  if (!parsedArgs) {
    return null;
  }

  const a = parsedArgs.alpha === undefined ? 1 : parseAlpha(parsedArgs.alpha);
  if (a === null) {
    return null;
  }

  if (fnName === "rgb" || fnName === "rgba") {
    const r = parseRgbChannel(parsedArgs.parts[0]);
    const g = parseRgbChannel(parsedArgs.parts[1]);
    const b = parseRgbChannel(parsedArgs.parts[2]);
    if (r === null || g === null || b === null) {
      return null;
    }
    return { r, g, b, a };
  }

  const h = parseHueDegrees(parsedArgs.parts[0]);
  const s = parsePercent01(parsedArgs.parts[1]);
  const l = parsePercent01(parsedArgs.parts[2]);
  if (h === null || s === null || l === null) {
    return null;
  }
  return hslToRgba(h, s, l, a);
}

function toHexByte(value: number, uppercase: boolean): string {
  const hex = clamp(Math.round(value), 0, 255).toString(16).padStart(2, "0");
  return uppercase ? hex.toUpperCase() : hex;
}

function toHexNibble(value: number, uppercase: boolean): string {
  const nibble = clamp(Math.round(clamp(Math.round(value), 0, 255) / 17), 0, 15).toString(16);
  return uppercase ? nibble.toUpperCase() : nibble;
}

function formatAlphaNumber(alpha: number): string {
  const rounded = Math.round(clamp(alpha, 0, 1) * 1000) / 1000;
  return rounded.toString();
}

function formatColorToken(color: RgbaColor, target: ColorTarget, settings: TransformSettings): string {
  const upper = settings.insertUppercaseHexNumbers;
  const r = clamp(Math.round(color.r), 0, 255);
  const g = clamp(Math.round(color.g), 0, 255);
  const b = clamp(Math.round(color.b), 0, 255);
  const aByte = clamp(Math.round(color.a * 255), 0, 255);

  switch (target) {
    case "hex6":
      return `#${toHexByte(r, upper)}${toHexByte(g, upper)}${toHexByte(b, upper)}`;
    case "hex8":
      return `#${toHexByte(r, upper)}${toHexByte(g, upper)}${toHexByte(b, upper)}${toHexByte(aByte, upper)}`;
    case "hex3":
      return `#${toHexNibble(r, upper)}${toHexNibble(g, upper)}${toHexNibble(b, upper)}`;
    case "hex4":
      return `#${toHexNibble(r, upper)}${toHexNibble(g, upper)}${toHexNibble(b, upper)}${toHexNibble(aByte, upper)}`;
    case "rgb":
      return `rgb(${r}, ${g}, ${b})`;
    case "rgba":
      return `rgba(${r}, ${g}, ${b}, ${formatAlphaNumber(color.a)})`;
    case "hsl": {
      const hsl = rgbaToHsl(color);
      return `hsl(${Math.round(hsl.h)}, ${Math.round(hsl.s)}%, ${Math.round(hsl.l)}%)`;
    }
    case "hsla": {
      const hsl = rgbaToHsl(color);
      return `hsla(${Math.round(hsl.h)}, ${Math.round(hsl.s)}%, ${Math.round(hsl.l)}%, ${formatAlphaNumber(hsl.a)})`;
    }
  }
}

const COLOR_TOKEN_REGEX =
  /(?<![\w#])#[0-9a-f]{8}(?![0-9a-f\w])|(?<![\w#])#[0-9a-f]{6}(?![0-9a-f\w])|(?<![\w#])#[0-9a-f]{4}(?![0-9a-f\w])|(?<![\w#])#[0-9a-f]{3}(?![0-9a-f\w])|\b(?:rgba?|hsla?)\([^)]+\)/gi;

export function convertColor(input: string, target: ColorTarget, settings: TransformSettings): ExecutionResult {
  let matchedCount = 0;
  const output = input.replace(COLOR_TOKEN_REGEX, (token) => {
    const parsed = parseColorToken(token);
    if (!parsed) {
      return token;
    }
    matchedCount++;
    return formatColorToken(parsed, target, settings);
  });

  if (input.trim().length > 0 && matchedCount === 0) {
    return { output, warning: "No supported color values found." };
  }

  return { output };
}

function measureVisualColumns(leading: string, tabWidth: number): number {
  let col = 0;
  for (const ch of leading) {
    if (ch === "\t") {
      col += tabWidth - (col % tabWidth);
    } else {
      col += 1;
    }
  }
  return col;
}

export function convertIndentation(
  input: string,
  mode: IndentationMode,
  fromSize: number,
  toSize: number,
): ExecutionResult {
  if (!Number.isInteger(fromSize) || fromSize < 1 || fromSize > 64) {
    throw new Error("From Size must be an integer between 1 and 64.");
  }
  if (!Number.isInteger(toSize) || toSize < 1 || toSize > 64) {
    throw new Error("To Size must be an integer between 1 and 64.");
  }

  const lines = splitLinesPreserveEmpty(input);
  const outputLines = lines.map((line) => {
    const match = /^([ \t]*)(.*)$/.exec(line);
    if (!match || match[1].length === 0) {
      return line;
    }
    const leading = match[1];
    const rest = match[2];

    if (mode === "tabsToSpaces") {
      const cols = measureVisualColumns(leading, toSize);
      return `${" ".repeat(cols)}${rest}`;
    }

    if (mode === "spacesToTabs") {
      const cols = measureVisualColumns(leading, fromSize);
      const tabs = Math.floor(cols / fromSize);
      const spaces = cols % fromSize;
      return `${"\t".repeat(tabs)}${" ".repeat(spaces)}${rest}`;
    }

    const cols = measureVisualColumns(leading, fromSize);
    const levels = Math.floor(cols / fromSize);
    const remainder = cols % fromSize;
    return `${" ".repeat(levels * toSize + remainder)}${rest}`;
  });

  return { output: joinLines(outputLines) };
}

export function convertLineEndings(input: string, target: LineEndingTarget): ExecutionResult {
  const eol = target === "crlf" ? "\r\n" : target === "cr" ? "\r" : "\n";
  const label = target.toUpperCase();
  let converted = 0;

  const normalized = input.replace(/\r\n|\r|\n/g, (match) => {
    if (match !== eol) {
      converted++;
    }
    return "\n";
  });

  const output = target === "lf" ? normalized : normalized.replace(/\n/g, eol);
  const message =
    converted === 0
      ? `No line endings needed conversion (already ${label}).`
      : `Converted ${converted} line ending${converted === 1 ? "" : "s"} to ${label}.`;

  return { output, message };
}

function parseHexBytes(input: string, requireEvenBytes = false): Buffer {
  const stripped = input.replace(/0x/gi, "").replace(/[\s,:;-]+/g, "");
  if (stripped.length === 0) {
    return Buffer.alloc(0);
  }
  if (!/^[0-9a-f]+$/i.test(stripped)) {
    throw new Error("Input contains invalid hexadecimal characters.");
  }
  if (stripped.length % 2 !== 0) {
    throw new Error("Hex byte input must contain an even number of hex digits.");
  }
  const buffer = Buffer.from(stripped, "hex");
  if (requireEvenBytes && buffer.length % 2 !== 0) {
    throw new Error("UTF-16 hex input must contain an even number of bytes.");
  }
  return buffer;
}

function formatHexBytes(buffer: Buffer, uppercase: boolean): string {
  if (buffer.length === 0) {
    return "";
  }
  const parts: string[] = [];
  for (const byte of buffer) {
    const hex = byte.toString(16).padStart(2, "0");
    parts.push(uppercase ? hex.toUpperCase() : hex);
  }
  return parts.join(" ");
}

function decodeTextStrict(buffer: Buffer, encoding: "utf-8" | "utf-16le" | "utf-16be"): string {
  try {
    return new TextDecoder(encoding, { fatal: true }).decode(buffer);
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    throw new Error(`Invalid ${encoding.toUpperCase()} byte sequence: ${reason}`);
  }
}

function ensureLatin1String(input: string): void {
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    if (code > 0xff) {
      throw new Error(
        `Character "${input[i]}" (U+${code.toString(16).toUpperCase().padStart(4, "0")}) is outside Latin-1 range (0x00–0xFF).`,
      );
    }
  }
}

export function convertEncoding(input: string, mode: EncodingMode, settings: TransformSettings): ExecutionResult {
  if (input.length === 0) {
    return { output: "" };
  }

  const upper = settings.insertUppercaseHexNumbers;

  switch (mode) {
    case "toUtf8Hex":
      return { output: formatHexBytes(Buffer.from(input, "utf8"), upper) };
    case "fromUtf8Hex":
      return { output: decodeTextStrict(parseHexBytes(input), "utf-8") };
    case "toUtf16LeHex":
      return { output: formatHexBytes(Buffer.from(input, "utf16le"), upper) };
    case "fromUtf16LeHex":
      return { output: decodeTextStrict(parseHexBytes(input, true), "utf-16le") };
    case "toUtf16BeHex": {
      const buf = Buffer.from(input, "utf16le");
      buf.swap16();
      return { output: formatHexBytes(buf, upper) };
    }
    case "fromUtf16BeHex":
      return { output: decodeTextStrict(parseHexBytes(input, true), "utf-16be") };
    case "toBinaryBytes": {
      const buf = Buffer.from(input, "utf8");
      return { output: Array.from(buf, (b) => b.toString(2).padStart(8, "0")).join(" ") };
    }
    case "fromBinaryBytes": {
      const trimmed = input.trim();
      if (trimmed.length === 0) {
        return { output: "" };
      }
      const tokens = /[\s,]+/.test(trimmed)
        ? trimmed.split(/[\s,]+/).filter(Boolean)
        : (trimmed.match(/.{1,8}/g) ?? []);
      const bytes = tokens.map((token) => {
        if (!/^[01]{1,8}$/.test(token)) {
          throw new Error(`Invalid binary byte token: "${token}". Expected 1–8 bits (0 or 1).`);
        }
        return parseInt(token, 2);
      });
      return { output: decodeTextStrict(Buffer.from(bytes), "utf-8") };
    }
    case "toDecimalBytes": {
      const buf = Buffer.from(input, "utf8");
      return { output: Array.from(buf, (b) => b.toString(10)).join(" ") };
    }
    case "fromDecimalBytes": {
      const trimmed = input.trim();
      if (trimmed.length === 0) {
        return { output: "" };
      }
      const tokens = trimmed.split(/[\s,]+/).filter(Boolean);
      const bytes = tokens.map((token) => {
        if (!/^\d+$/.test(token)) {
          throw new Error(`Invalid decimal byte token: "${token}". Expected integer 0–255.`);
        }
        const value = Number(token);
        if (value < 0 || value > 255) {
          throw new Error(`Decimal byte out of range (0–255): "${token}".`);
        }
        return value;
      });
      return { output: decodeTextStrict(Buffer.from(bytes), "utf-8") };
    }
    case "toLatin1Hex":
      ensureLatin1String(input);
      return { output: formatHexBytes(Buffer.from(input, "latin1"), upper) };
    case "fromLatin1Hex":
      return { output: parseHexBytes(input).toString("latin1") };
    case "fixMojibakeLatin1ToUtf8":
      ensureLatin1String(input);
      return { output: decodeTextStrict(Buffer.from(input, "latin1"), "utf-8") };
    case "fixMojibakeUtf8ToLatin1":
      return { output: Buffer.from(input, "utf8").toString("latin1") };
  }
}
