import { joinLines, splitLinesPreserveEmpty } from "../../types";

export function affixLines(input: string, prefix: string, suffix: string): string {
  return joinLines(splitLinesPreserveEmpty(input).map((line) => `${prefix}${line}${suffix}`));
}
