import { ExecutionResult, TransformSettings, joinLines, splitLinesPreserveEmpty } from "../types";

export type FilterType = "include" | "exclude";
export type FilterSourceType = "string" | "regex";
export type FilterTarget = "replace" | "copy" | "cut";

export function filterLines(
  input: string,
  filter: string,
  options: {
    filterType: FilterType;
    sourceType: FilterSourceType;
    target: FilterTarget;
    settings: TransformSettings;
  },
): ExecutionResult {
  if (!filter) {
    throw new Error("Filter text cannot be empty.");
  }

  const caseSensitive = options.settings.caseSensitiveFiltering;
  let matchesLine: (line: string) => boolean;
  if (options.sourceType === "regex") {
    let regexObject: RegExp;
    try {
      regexObject = new RegExp(filter, caseSensitive ? undefined : "i");
    } catch (err) {
      throw new Error(`Invalid regular expression: ${err instanceof Error ? err.message : String(err)}`);
    }
    matchesLine = (line) => regexObject.test(line);
  } else {
    const normalizedFilter = caseSensitive ? filter : filter.toLocaleLowerCase();
    matchesLine = (line) => {
      const hay = caseSensitive ? line : line.toLocaleLowerCase();
      return hay.includes(normalizedFilter);
    };
  }

  const lines = splitLinesPreserveEmpty(input);
  const matchedLines: string[] = [];
  const unmatchedLines: string[] = [];

  for (const line of lines) {
    let matched = matchesLine(line);
    if (options.filterType === "exclude") {
      matched = !matched;
    }

    if (matched) {
      matchedLines.push(line);
    } else {
      unmatchedLines.push(line);
    }
  }

  const matchedText = joinLines(matchedLines);
  const unmatchedText = joinLines(unmatchedLines);

  if (options.target === "copy") {
    return {
      output: matchedText,
      clipboardText: matchedText,
      copyOnly: true,
      message: `Copied ${matchedLines.length} matching line(s) to clipboard`,
    };
  }

  if (options.target === "cut") {
    return {
      output: unmatchedText,
      clipboardText: matchedText,
      message: `Cut ${matchedLines.length} matching line(s) to clipboard`,
    };
  }

  return {
    output: matchedText,
    message: `${matchedLines.length} of ${lines.length} line(s) matched`,
  };
}
