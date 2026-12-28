import { joinLines, splitLinesPreserveEmpty } from "../../types";

export type AffixVariablesMode = "auto" | "literal";

function renderAffix(template: string, lineNumber: number, text: string): string {
  return template.replace(/\{\{(n|line|text)\}\}/g, (_match, token: string) =>
    token === "text" ? text : String(lineNumber),
  );
}

export function affixLines(
  input: string,
  prefix: string,
  suffix: string,
  useVariables: AffixVariablesMode = "auto",
): string {
  const lines = splitLinesPreserveEmpty(input);
  if (useVariables === "literal") {
    return joinLines(lines.map((line) => `${prefix}${line}${suffix}`));
  }
  return joinLines(
    lines.map((line, idx) => `${renderAffix(prefix, idx + 1, line)}${line}${renderAffix(suffix, idx + 1, line)}`),
  );
}
