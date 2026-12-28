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
  keywords: ["sql", "in", "list", "array", "json", "python", "javascript", "markdown", "checklist", "comma", "lines"],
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
    return convertLinesToList(ctx.input, mode);
  },
};
