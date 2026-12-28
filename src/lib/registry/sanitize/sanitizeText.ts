import { SanitizeTextMode, sanitizeText } from "../../transforms/sanitize/sanitizeText";
import { CommandDefinition } from "../../types";

export const sanitizeTextCommand: CommandDefinition = {
  id: "textPowerTools.sanitizeText",
  cliName: "cmd-sanitize-text",
  title: "Sanitize Text",
  category: "Sanitize",
  kind: "transform",
  customView: "optionList",
  keywords: ["sanitize", "strip", "html", "tags", "ansi", "control", "ascii", "diacritics", "accents", "latinize"],
  parameters: [
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "ansiAndControl",
      options: [
        { title: "ANSI escape codes & control chars", value: "ansiAndControl" },
        { title: "ANSI escape codes only", value: "ansi" },
        { title: "Control characters only", value: "control" },
        { title: "Strip HTML tags", value: "htmlTags" },
        { title: "Remove non-ASCII characters", value: "nonAscii" },
        { title: "Remove diacritics / accents", value: "diacritics" },
      ],
    },
  ],
  execute: (ctx) => ({
    output: sanitizeText(ctx.input, (ctx.params.mode as SanitizeTextMode) || "ansiAndControl"),
  }),
};
