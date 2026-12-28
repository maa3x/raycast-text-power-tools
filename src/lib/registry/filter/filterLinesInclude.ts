import { FilterSourceType, FilterTarget, filterLines } from "../../transforms/filter";
import { CommandDefinition } from "../../types";

export const filterLinesIncludeCommand: CommandDefinition = {
  id: "textPowerTools.filterLinesInclude",
  cliName: "cmd-filter-lines-include",
  title: "Filter Lines (Include)",
  category: "Filter",
  kind: "transform",
  keywords: ["grep", "include", "contains", "match", "regex", "copy", "cut"],
  parameters: [
    {
      name: "filter",
      label: "Filter Pattern",
      type: "text",
      placeholder: "Text or regex to match...",
      required: true,
      historyKey: "history.filterText-string",
    },
    {
      name: "sourceType",
      label: "Match Mode",
      type: "select",
      defaultValue: "string",
      options: [
        { title: "String", value: "string" },
        { title: "Regex (grep)", value: "regex" },
      ],
    },
    {
      name: "target",
      label: "Action",
      type: "select",
      defaultValue: "replace",
      options: [
        { title: "Filter result", value: "replace" },
        { title: "Copy matching lines", value: "copy" },
        { title: "Cut matching lines", value: "cut" },
      ],
    },
  ],
  execute: (ctx) =>
    filterLines(ctx.input, ctx.params.filter ?? "", {
      filterType: "include",
      sourceType: (ctx.params.sourceType as FilterSourceType) || "string",
      target: (ctx.params.target as FilterTarget) || "replace",
      settings: ctx.settings,
    }),
};
