import { FindReplaceMode, findAndReplace } from "../../transforms/findReplace";
import { CommandDefinition } from "../../types";

function parseFindReplaceMode(raw: string | undefined): FindReplaceMode {
  if (raw === "literalInsensitive" || raw === "regex" || raw === "regexInsensitive" || raw === "regexMultiline") {
    return raw;
  }
  return "literal";
}

export const findReplaceCommand: CommandDefinition = {
  id: "textPowerTools.findReplace",
  cliName: "cmd-find-replace",
  title: "Find & Replace",
  category: "Sanitize",
  kind: "transform",
  lineBased: false,
  keywords: ["find", "replace", "search", "substitute", "regex", "sed", "text"],
  parameters: [
    {
      name: "find",
      label: "Find",
      type: "text",
      placeholder: "Search text or regex",
      required: true,
      historyKey: "findReplace.find",
    },
    {
      name: "replace",
      label: "Replace",
      type: "text",
      placeholder: "Replacement (supports \\n, \\t, $1)",
      required: false,
      historyKey: "findReplace.replace",
    },
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "literal",
      options: [
        { title: "Literal (case-sensitive)", value: "literal" },
        { title: "Literal (case-insensitive)", value: "literalInsensitive" },
        { title: "Regex", value: "regex" },
        { title: "Regex (case-insensitive)", value: "regexInsensitive" },
        { title: "Regex (multiline)", value: "regexMultiline" },
      ],
    },
  ],
  execute: (ctx) =>
    findAndReplace(ctx.input, ctx.params.find ?? "", ctx.params.replace ?? "", parseFindReplaceMode(ctx.params.mode)),
};
