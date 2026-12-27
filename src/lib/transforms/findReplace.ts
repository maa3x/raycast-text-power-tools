import { ExecutionResult } from "../types";

export type FindReplaceMode = "literal" | "literalInsensitive" | "regex" | "regexInsensitive" | "regexMultiline";

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function unescapeReplacement(raw: string): string {
  return raw.replace(/\\([nrt\\])/g, (_, ch: string) => {
    switch (ch) {
      case "n":
        return "\n";
      case "r":
        return "\r";
      case "t":
        return "\t";
      case "\\":
        return "\\";
      default:
        return `\\${ch}`;
    }
  });
}

function buildPattern(find: string, mode: FindReplaceMode): { regex: RegExp; isLiteral: boolean } {
  switch (mode) {
    case "literal":
      return { regex: new RegExp(escapeRegExp(find), "g"), isLiteral: true };
    case "literalInsensitive":
      return { regex: new RegExp(escapeRegExp(find), "gi"), isLiteral: true };
    case "regex":
    case "regexInsensitive":
    case "regexMultiline": {
      const flags = mode === "regexInsensitive" ? "gi" : mode === "regexMultiline" ? "gm" : "g";
      try {
        return { regex: new RegExp(find, flags), isLiteral: false };
      } catch (err) {
        const reason = err instanceof Error ? err.message : String(err);
        throw new Error(`Invalid regex "${find}": ${reason}`);
      }
    }
  }
}

function countMatches(input: string, regex: RegExp): number {
  const counter = new RegExp(regex.source, regex.flags);
  let count = 0;
  let match: RegExpExecArray | null;
  while ((match = counter.exec(input)) !== null) {
    count += 1;
    if (match[0].length === 0) {
      counter.lastIndex += 1;
    }
  }
  return count;
}

export function findAndReplace(input: string, find: string, replace: string, mode: FindReplaceMode): ExecutionResult {
  if (find === "") {
    throw new Error("Find pattern cannot be empty.");
  }

  const { regex, isLiteral } = buildPattern(find, mode);
  const replacement = unescapeReplacement(replace);

  let count = 0;
  let output: string;

  if (isLiteral) {
    output = input.replace(regex, () => {
      count += 1;
      return replacement;
    });
  } else {
    count = countMatches(input, regex);
    output = input.replace(regex, replacement);
  }

  return {
    output,
    message: `Replaced ${count} match${count === 1 ? "" : "es"}`,
  };
}
