import { ExecutionResult } from "../types";

export type FindReplaceMode = "literal" | "literalInsensitive" | "regex" | "regexInsensitive" | "regexMultiline";
export type FindReplaceScope = "all" | "firstInText" | "firstPerLine";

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

function buildPattern(find: string, mode: FindReplaceMode, global = true): { regex: RegExp; isLiteral: boolean } {
  const g = global ? "g" : "";
  switch (mode) {
    case "literal":
      return { regex: new RegExp(escapeRegExp(find), g), isLiteral: true };
    case "literalInsensitive":
      return { regex: new RegExp(escapeRegExp(find), `${g}i`), isLiteral: true };
    case "regex":
    case "regexInsensitive":
    case "regexMultiline": {
      const flags = mode === "regexInsensitive" ? `${g}i` : mode === "regexMultiline" ? `${g}m` : g;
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

export function findAndReplace(
  input: string,
  find: string,
  replace: string,
  mode: FindReplaceMode,
  scope: FindReplaceScope = "all",
): ExecutionResult {
  if (find === "") {
    throw new Error("Find pattern cannot be empty.");
  }

  const replacement = unescapeReplacement(replace);
  let count = 0;
  let output: string;

  if (scope === "firstInText") {
    const { regex, isLiteral } = buildPattern(find, mode, false);
    if (regex.test(input)) {
      count = 1;
      output = isLiteral ? input.replace(regex, () => replacement) : input.replace(regex, replacement);
    } else {
      output = input;
    }
  } else if (scope === "firstPerLine") {
    const { regex, isLiteral } = buildPattern(find, mode, false);
    const parts = input.split(/(\r?\n)/);
    for (let i = 0; i < parts.length; i += 2) {
      const line = parts[i];
      if (regex.test(line)) {
        count += 1;
        parts[i] = isLiteral ? line.replace(regex, () => replacement) : line.replace(regex, replacement);
      }
    }
    output = parts.join("");
  } else {
    const { regex, isLiteral } = buildPattern(find, mode, true);
    if (isLiteral) {
      output = input.replace(regex, () => {
        count += 1;
        return replacement;
      });
    } else {
      count = countMatches(input, regex);
      output = input.replace(regex, replacement);
    }
  }

  return {
    output,
    message: `Replaced ${count} match${count === 1 ? "" : "es"}`,
  };
}
