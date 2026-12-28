export type QuoteType = "all" | "double" | "single" | "backtick" | "sql";

function getTargetQuotes(quoteType: Exclude<QuoteType, "sql">): Set<string> {
  switch (quoteType) {
    case "double":
      return new Set(['"']);
    case "single":
      return new Set(["'"]);
    case "backtick":
      return new Set(["`"]);
    case "all":
      return new Set(['"', "'", "`"]);
  }
}

export function escapeQuotes(input: string, direction: "escape" | "unescape", quoteType: QuoteType): string {
  if (quoteType === "sql") {
    return direction === "escape" ? input.replace(/'/g, "''") : input.replace(/''/g, "'");
  }
  const targets = getTargetQuotes(quoteType);
  let result = "";
  let i = 0;
  while (i < input.length) {
    const ch = input[i];
    if (targets.has(ch)) {
      let backslashes = 0;
      let j = i - 1;
      while (j >= 0 && input[j] === "\\") {
        backslashes++;
        j--;
      }
      if (direction === "escape") {
        if (backslashes % 2 === 0) {
          result += "\\";
        }
        result += ch;
      } else {
        if (backslashes % 2 === 1 && result.endsWith("\\")) {
          result = result.slice(0, -1);
        }
        result += ch;
      }
    } else {
      result += ch;
    }
    i++;
  }
  return result;
}
