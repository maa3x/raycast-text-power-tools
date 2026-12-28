import { parseIntParam } from "../../params";
import { LinesToListMode, convertLinesToList } from "../../transforms/linesToList";
import { CommandDefinition } from "../../types";

export const linesToListCommand: CommandDefinition = {
  id: "textPowerTools.linesToList",
  cliName: "cmd-lines-to-list",
  title: "Lines to Code List / SQL IN",
  category: "Format",
  kind: "transform",
  lineBased: true,
  customView: "optionList",
  keywords: [
    "sql",
    "in",
    "list",
    "array",
    "json",
    "python",
    "javascript",
    "markdown",
    "checklist",
    "comma",
    "lines",
    "chunk",
  ],
  parameters: [
    {
      name: "mode",
      label: "Format",
      type: "select",
      defaultValue: "sqlSingle",
      options: [
        { title: "SQL IN (single quotes): ('a', 'b')", value: "sqlSingle" },
        { title: 'SQL IN (double quotes): ("a", "b")', value: "sqlDouble" },
        { title: "SQL IN (numbers): (1, 2, 3)", value: "sqlNumbers" },
        { title: 'JSON array: ["a", "b"]', value: "jsonArray" },
        { title: "JS single-quoted array: ['a', 'b']", value: "jsSingleArray" },
        { title: "Python list: ['a', 'b']", value: "pythonList" },
        { title: "Comma-separated: a, b, c", value: "commaList" },
        { title: "Markdown bullets: - a", value: "markdownBullets" },
        { title: "Markdown checklist: - [ ] a", value: "markdownChecklist" },
        { title: "Markdown numbered: 1. a", value: "markdownNumbered" },
      ],
    },
    {
      name: "chunkSize",
      label: "Chunk Size (0 = single list)",
      type: "number",
      defaultValue: "0",
      placeholder: "0",
      required: false,
      inline: false,
    },
  ],
  execute: (ctx) => {
    const allowed: LinesToListMode[] = [
      "sqlSingle",
      "sqlDouble",
      "sqlNumbers",
      "jsonArray",
      "jsSingleArray",
      "pythonList",
      "commaList",
      "markdownBullets",
      "markdownChecklist",
      "markdownNumbered",
    ];
    const mode: LinesToListMode = allowed.includes(ctx.params.mode as LinesToListMode)
      ? (ctx.params.mode as LinesToListMode)
      : "sqlSingle";
    const chunkSize = parseIntParam(ctx.params.chunkSize, 0, "Chunk size");
    return convertLinesToList(ctx.input, mode, true, true, chunkSize);
  },
};
