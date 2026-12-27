import { parseIntParam } from "../params";
import { countGraphemes, segmentGraphemes } from "../text";
import { joinLines, splitLinesPreserveEmpty } from "../types";

export type SplitLinesMode = "bySeparator" | "everyNthLine" | "atMaxLengthWord" | "atMaxLengthHard";
export type JoinLinesMode = "withSeparator" | "everyNthLine" | "forMinLength";

function parsePositiveIntValue(raw: string | undefined, label: string): number {
  const trimmed = raw?.trim() ?? "";
  if (trimmed === "") {
    throw new Error(`${label} must be a positive integer.`);
  }
  const value = parseIntParam(trimmed, 0, label);
  if (value < 1) {
    throw new Error(`${label} must be a positive integer.`);
  }
  return value;
}

function wrapLineAtWordBoundary(line: string, maxLength: number): string[] {
  if (line === "" || countGraphemes(line) <= maxLength) {
    return [line];
  }
  const words = line.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return [""];
  }
  const wrapped: string[] = [];
  let current = words[0];
  let currentLen = countGraphemes(current);

  for (let i = 1; i < words.length; i++) {
    const word = words[i];
    const wordLen = countGraphemes(word);
    if (currentLen + 1 + wordLen <= maxLength) {
      current += ` ${word}`;
      currentLen += 1 + wordLen;
    } else {
      wrapped.push(current);
      current = word;
      currentLen = wordLen;
    }
  }
  wrapped.push(current);
  return wrapped;
}

function wrapLineHard(line: string, maxLength: number): string[] {
  if (line === "") {
    return [""];
  }
  const graphemes = segmentGraphemes(line);
  if (graphemes.length <= maxLength) {
    return [line];
  }
  const chunks: string[] = [];
  for (let i = 0; i < graphemes.length; i += maxLength) {
    chunks.push(graphemes.slice(i, i + maxLength).join(""));
  }
  return chunks;
}

export function splitLines(input: string, mode: SplitLinesMode, value: string): string {
  switch (mode) {
    case "bySeparator": {
      if (!value) {
        throw new Error("Split separator cannot be empty.");
      }
      const result: string[] = [];
      for (const line of splitLinesPreserveEmpty(input)) {
        result.push(...line.split(value));
      }
      return joinLines(result);
    }
    case "everyNthLine": {
      const n = parsePositiveIntValue(value, "Lines per group");
      if (input === "") {
        return "";
      }
      const lines = splitLinesPreserveEmpty(input);
      const result: string[] = [];
      for (let i = 0; i < lines.length; i++) {
        if (i > 0 && i % n === 0) {
          result.push("");
        }
        result.push(lines[i]);
      }
      return joinLines(result);
    }
    case "atMaxLengthWord": {
      const maxLength = parsePositiveIntValue(value, "Max length");
      const result: string[] = [];
      for (const line of splitLinesPreserveEmpty(input)) {
        result.push(...wrapLineAtWordBoundary(line, maxLength));
      }
      return joinLines(result);
    }
    case "atMaxLengthHard": {
      const maxLength = parsePositiveIntValue(value, "Max length");
      const result: string[] = [];
      for (const line of splitLinesPreserveEmpty(input)) {
        result.push(...wrapLineHard(line, maxLength));
      }
      return joinLines(result);
    }
  }
}

export function joinLinesTransform(
  input: string,
  mode: JoinLinesMode,
  separator = " ",
  countOrLength?: string,
): string {
  const lines = splitLinesPreserveEmpty(input);
  switch (mode) {
    case "withSeparator":
      return lines.join(separator);
    case "everyNthLine": {
      const n = parsePositiveIntValue(countOrLength, "Lines per group");
      if (n === 1) {
        return joinLines(lines);
      }
      const result: string[] = [];
      for (let i = 0; i < lines.length; i++) {
        if (i % n === 0) {
          result.push(lines[i]);
        } else {
          result[result.length - 1] += separator + lines[i];
        }
      }
      return joinLines(result);
    }
    case "forMinLength": {
      const minLength = parsePositiveIntValue(countOrLength, "Minimum length");
      if (input === "") {
        return "";
      }
      const result: string[] = [];
      let current = lines[0];
      for (let i = 1; i < lines.length; i++) {
        if (countGraphemes(current) < minLength) {
          current += separator + lines[i];
        } else {
          result.push(current);
          current = lines[i];
        }
      }
      result.push(current);
      return joinLines(result);
    }
  }
}
