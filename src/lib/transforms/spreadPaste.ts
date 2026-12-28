import { joinLines, splitLinesPreserveEmpty } from "../types";

export function spreadPaste(
  input: string,
  clipboard: string,
  options: { repeat: boolean; skipEmpty: boolean },
): string {
  const targetLines = splitLinesPreserveEmpty(input);
  let normalizedClipboard = clipboard.replace(/\r\n/g, "\n");
  if (normalizedClipboard.endsWith("\n")) {
    normalizedClipboard = normalizedClipboard.slice(0, -1);
  }
  const rawClipLines = splitLinesPreserveEmpty(normalizedClipboard);
  const clipLines = options.skipEmpty ? rawClipLines.filter((l) => l !== "") : rawClipLines;
  if (clipLines.length === 0) {
    return input;
  }
  return joinLines(
    targetLines.map((line, i) => {
      if (!options.repeat && i >= clipLines.length) {
        return line;
      }
      return clipLines[i % clipLines.length];
    }),
  );
}
