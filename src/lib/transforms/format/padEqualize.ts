import { MAX_OUTPUT_CHARS, MAX_PAD_LENGTH } from "../../params";
import { countGraphemes, segmentGraphemes } from "../../text";
import { joinLines, splitLinesPreserveEmpty } from "../../types";

function makePadGenerator(fillString: string): { pad: string; byteRatio: number; make: (needed: number) => string } {
  const pad = fillString || " ";
  const padGraphemes = segmentGraphemes(pad);
  const byteRatio = Math.max(1, Math.ceil(pad.length / padGraphemes.length));
  return {
    pad,
    byteRatio,
    make: (needed: number): string => {
      if (needed <= 0) {
        return "";
      }
      const fullRepeats = Math.floor(needed / padGraphemes.length);
      const remainder = needed % padGraphemes.length;
      return pad.repeat(fullRepeats) + (remainder > 0 ? padGraphemes.slice(0, remainder).join("") : "");
    },
  };
}

export function padLines(input: string, direction: "start" | "end", length: number, fillString: string): string {
  if (!Number.isFinite(length)) {
    throw new Error("The entered pad length is not a valid number.");
  }
  if (length < 0) {
    throw new Error("Pad length cannot be negative.");
  }
  if (length > MAX_PAD_LENGTH) {
    throw new Error(`Pad length cannot exceed ${MAX_PAD_LENGTH}.`);
  }
  const lines = splitLinesPreserveEmpty(input);
  const padGen = makePadGenerator(fillString);
  if (Math.max(length, 0) * lines.length * padGen.byteRatio > MAX_OUTPUT_CHARS) {
    throw new Error("Result would be too large to generate.");
  }
  return joinLines(
    lines.map((line) => {
      const needed = length - countGraphemes(line);
      if (needed <= 0) {
        return line;
      }
      const padding = padGen.make(needed);
      return direction === "start" ? `${padding}${line}` : `${line}${padding}`;
    }),
  );
}

export type PadEqualizeMode = "padStart" | "padEnd" | "equalizeLeft" | "equalizeRight" | "equalizeCenter";

export function padEqualizeLines(
  input: string,
  mode: PadEqualizeMode,
  length: number | undefined,
  fillString: string,
): string {
  if (mode === "padStart") {
    return padLines(input, "start", length ?? Number.NaN, fillString);
  }
  if (mode === "padEnd") {
    return padLines(input, "end", length ?? Number.NaN, fillString);
  }

  const lines = splitLinesPreserveEmpty(input);
  const widths = lines.map((line) => countGraphemes(line));
  const maxWidth = widths.reduce((max, w) => (w > max ? w : max), 0);
  if (maxWidth > MAX_PAD_LENGTH) {
    throw new Error(`Equalized line width cannot exceed ${MAX_PAD_LENGTH}.`);
  }
  const padGen = makePadGenerator(fillString);
  if (maxWidth * lines.length * padGen.byteRatio > MAX_OUTPUT_CHARS) {
    throw new Error("Result would be too large to generate.");
  }

  return joinLines(
    lines.map((line, i) => {
      const needed = maxWidth - widths[i];
      if (needed <= 0) {
        return line;
      }
      if (mode === "equalizeRight") {
        return `${padGen.make(needed)}${line}`;
      }
      if (mode === "equalizeCenter") {
        const leftNeeded = Math.floor(needed / 2);
        const rightNeeded = needed - leftNeeded;
        return `${padGen.make(leftNeeded)}${line}${padGen.make(rightNeeded)}`;
      }
      return `${line}${padGen.make(needed)}`;
    }),
  );
}
