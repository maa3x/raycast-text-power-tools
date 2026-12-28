import { ExecutionResult, TransformSettings } from "../../types";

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
  let position = 1;
  for (let i = 0; i < input.length; ) {
    const codePoint = input.codePointAt(i)!;
    const ch = String.fromCodePoint(codePoint);
    if (codePoint > 0xff) {
      throw new Error(
        `Character "${ch}" (U+${codePoint.toString(16).toUpperCase().padStart(4, "0")}) at position ${position} is outside Latin-1 range (0x00–0xFF).`,
      );
    }
    i += codePoint > 0xffff ? 2 : 1;
    position += 1;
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
