import { ExecutionResult, TransformSettings } from "../../types";

export type ColorTarget = "hex6" | "hex8" | "hex3" | "hex4" | "rgb" | "rgba" | "hsl" | "hsla";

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
