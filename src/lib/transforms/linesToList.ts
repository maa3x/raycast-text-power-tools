import { ExecutionResult, joinLines, splitLinesPreserveEmpty } from "../types";

export type LinesToListMode =
  | "sqlSingle"
  | "sqlDouble"
  | "sqlNumbers"
  | "jsonArray"
  | "jsSingleArray"
  | "pythonList"
  | "commaList"
  | "markdownBullets"
  | "markdownChecklist"
  | "markdownNumbered";

function escapeSingleQuoted(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

const NUMERIC_REGEX = /^-?\d+(?:\.\d+)?$/;

export function convertLinesToList(
  input: string,
  mode: LinesToListMode,
  trimItems = true,
  skipEmpty = true,
): ExecutionResult {
  const rawLines = splitLinesPreserveEmpty(input);
  const items = rawLines
    .map((line) => (trimItems ? line.trim() : line))
    .filter((line) => (skipEmpty ? line.length > 0 : true));

  if (items.length === 0) {
    return { output: "", message: "0 items" };
  }

  let output = "";
  let warning: string | undefined;

  switch (mode) {
    case "sqlSingle":
      output = `(${items.map((item) => `'${item.replace(/'/g, "''")}'`).join(", ")})`;
      break;
    case "sqlDouble":
      output = `(${items.map((item) => `"${item.replace(/"/g, '""')}"`).join(", ")})`;
      break;
    case "sqlNumbers": {
      const invalid = items.filter((item) => !NUMERIC_REGEX.test(item));
      if (invalid.length > 0) {
        warning = `${invalid.length} non-numeric item${invalid.length === 1 ? "" : "s"} quoted/kept as-is`;
      }
      output = `(${items.map((item) => (NUMERIC_REGEX.test(item) ? item : `'${item.replace(/'/g, "''")}'`)).join(", ")})`;
      break;
    }
    case "jsonArray":
      output = JSON.stringify(items);
      break;
    case "jsSingleArray":
    case "pythonList":
      output = `[${items.map((item) => `'${escapeSingleQuoted(item)}'`).join(", ")}]`;
      break;
    case "commaList":
      output = items.join(", ");
      break;
    case "markdownBullets":
      output = joinLines(items.map((item) => `- ${item}`));
      break;
    case "markdownChecklist":
      output = joinLines(items.map((item) => `- [ ] ${item}`));
      break;
    case "markdownNumbered":
      output = joinLines(items.map((item, idx) => `${idx + 1}. ${item}`));
      break;
  }

  return {
    output,
    message: `Formatted ${items.length} item${items.length === 1 ? "" : "s"}`,
    warning,
  };
}
