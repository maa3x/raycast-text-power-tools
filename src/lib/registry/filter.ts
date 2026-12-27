import { CommandDefinition } from "../types";
import { FilterSourceType, FilterTarget, filterLines } from "../transforms/filter";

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

export const filterLinesExcludeCommand: CommandDefinition = {
  id: "textPowerTools.filterLinesExclude",
  cliName: "cmd-filter-lines-exclude",
  title: "Filter Lines (Exclude)",
  category: "Filter",
  kind: "transform",
  keywords: ["grep", "exclude", "remove", "invert", "regex", "copy", "cut"],
  parameters: [
    {
      name: "filter",
      label: "Filter Pattern",
      type: "text",
      placeholder: "Text or regex to exclude...",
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
      filterType: "exclude",
      sourceType: (ctx.params.sourceType as FilterSourceType) || "string",
      target: (ctx.params.target as FilterTarget) || "replace",
      settings: ctx.settings,
    }),
};

export const clearFilterHistoryCommand: CommandDefinition = {
  id: "textPowerTools.clearFilterHistory",
  cliName: "cmd-clear-filter-history",
  title: "Clear Filter & Extract History",
  category: "Filter",
  kind: "clearHistory",
  keywords: ["clear", "history", "reset"],
  historyKeys: ["history.filterText-string", "history.extractInfo-filter", "history.extractInfo-replacement"],
};

export const FILTER_COMMANDS: CommandDefinition[] = [
  filterLinesIncludeCommand,
  filterLinesExcludeCommand,
  clearFilterHistoryCommand,
];
