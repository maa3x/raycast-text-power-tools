import { SanitizeTextMode, parseAllowedControlChars, sanitizeText } from "../../transforms/sanitize/sanitizeText";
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
    {
      name: "allowedControl",
      label: "Allowed Control Characters",
      type: "text",
      defaultValue: "tab,newline",
      placeholder: "tab,newline,cr or none",
      required: false,
      inline: false,
    },
  ],
  execute: (ctx) => {
    const mode = (ctx.params.mode as SanitizeTextMode) || "ansiAndControl";
    const allowedControl = ctx.params.allowedControl ?? "tab,newline";
    const output = sanitizeText(ctx.input, mode, allowedControl);
    if (mode === "control" || mode === "ansiAndControl") {
      const { labels } = parseAllowedControlChars(allowedControl);
      const allowedSummary = labels.length > 0 ? labels.join(", ") : "none";
      return { output, message: `Allowed control chars preserved: ${allowedSummary}` };
    }
    return { output };
  },
};
