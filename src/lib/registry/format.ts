import { parseIntParam } from "../params";
import {
  PadEqualizeMode,
  TablePaddingMode,
  ToggleQuotesBracketsMode,
  affixLines,
  alignToSeparator,
  formatContentAsTable,
  padEqualizeLines,
  toggleQuotesBrackets,
} from "../transforms/format";
import { LinesToListMode, convertLinesToList } from "../transforms/linesToList";
import { commaizeNumbers } from "../transforms/numbers";
import { CommandDefinition } from "../types";

export const commaizeNumbersCommand: CommandDefinition = {
  id: "textPowerTools.commaizeNumbers",
  cliName: "cmd-commaize-numbers",
  title: "Commaize / Format Numbers",
  category: "Format",
  kind: "transform",
  customView: "optionList",
  keywords: ["comma", "commaize", "thousands", "separator", "format", "number", "numeric"],
  parameters: [
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "add",
      options: [
        { title: "Add separators", value: "add" },
        { title: "Remove separators", value: "remove" },
      ],
    },
    {
      name: "separator",
      label: "Separator",
      type: "select",
      defaultValue: ",",
      options: [
        { title: "Comma (,)", value: "," },
        { title: "Underscore (_)", value: "_" },
        { title: "Space ( )", value: " " },
      ],
    },
  ],
  execute: (ctx) => ({
    output: commaizeNumbers(
      ctx.input,
      ctx.params.mode === "remove" ? "remove" : "add",
      ctx.params.separator === "_" || ctx.params.separator === " " ? ctx.params.separator : ",",
    ),
  }),
};

export const formatContentAsTableCommand: CommandDefinition = {
  id: "textPowerTools.formatContentAsTable",
  cliName: "cmd-format-content-as-table",
  title: "Format as Table",
  category: "Format",
  kind: "transform",
  keywords: ["table", "align", "csv", "tsv", "pipe", "semicolon", "markdown", "gfm"],
  parameters: [
    {
      name: "delimiter",
      label: "Delimiter (or \\t for tab)",
      type: "text",
      defaultValue: "|",
      placeholder: "| , ; or \\t",
      required: false,
    },
    {
      name: "padding",
      label: "Padding",
      type: "select",
      defaultValue: "padded",
      options: [
        { title: "Pad around delimiter", value: "padded" },
        { title: "Compact", value: "compact" },
        { title: "Markdown table (GFM)", value: "markdown" },
      ],
    },
  ],
  execute: (ctx) => {
    const raw = ctx.params.delimiter || "|";
    const delimiter = raw === "\\t" ? "\t" : raw;
    const mode: TablePaddingMode =
      ctx.params.padding === "compact" ? "compact" : ctx.params.padding === "markdown" ? "markdown" : "padded";
    return { output: formatContentAsTable(ctx.input, delimiter, mode) };
  },
};

export const toggleQuotesBracketsCommand: CommandDefinition = {
  id: "textPowerTools.toggleQuotesBrackets",
  cliName: "cmd-toggle-quotes-brackets",
  title: "Toggle Quotes / Brackets",
  category: "Format",
  kind: "transform",
  customView: "optionList",
  keywords: ["quotes", "single", "double", "backtick", "brackets", "parentheses", "curly", "square", "angle", "toggle"],
  parameters: [
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "quotesSingleDouble",
      requireInlineSelection: true,
      options: [
        { title: "Quotes: ' ↔ \"", value: "quotesSingleDouble" },
        { title: "Quotes cycle: ' → \" → ` → '", value: "quotesCycle" },
        { title: "Brackets: () ↔ []", value: "bracketsRoundSquare" },
        { title: "Brackets: [] ↔ {}", value: "bracketsSquareCurly" },
        { title: "Brackets: () ↔ {}", value: "bracketsRoundCurly" },
        { title: "Brackets: <> ↔ []", value: "bracketsAngle" },
      ],
    },
  ],
  execute: (ctx) => {
    const mode = (ctx.params.mode || "quotesSingleDouble") as ToggleQuotesBracketsMode;
    return { output: toggleQuotesBrackets(ctx.input, mode) };
  },
};

export const padEqualizeLinesCommand: CommandDefinition = {
  id: "textPowerTools.padEqualizeLines",
  cliName: "cmd-pad-equalize-lines",
  title: "Pad / Equalize Lines",
  category: "Format",
  kind: "transform",
  keywords: ["pad", "equalize", "left", "right", "center", "align", "width"],
  parameters: [
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "padStart",
      requireInlineSelection: true,
      options: [
        { title: "Pad start (left)", value: "padStart" },
        { title: "Pad end (right)", value: "padEnd" },
        { title: "Equalize left (pad end)", value: "equalizeLeft" },
        { title: "Equalize right (pad start)", value: "equalizeRight" },
        { title: "Equalize center", value: "equalizeCenter" },
      ],
    },
    {
      name: "length",
      label: "Target Length (padStart / padEnd)",
      type: "number",
      required: false,
      placeholder: "10",
    },
    {
      name: "padString",
      label: "Pad String (optional)",
      type: "text",
      required: false,
      placeholder: "Default pad char",
    },
  ],
  execute: (ctx) => {
    const mode = (ctx.params.mode || "padStart") as PadEqualizeMode;
    let length: number | undefined;
    if (mode === "padStart" || mode === "padEnd") {
      if ((ctx.params.length?.trim() ?? "") === "") {
        throw new Error("Target length is required for padStart and padEnd modes.");
      }
      length = parseIntParam(ctx.params.length, 0, "Target length");
    }
    return {
      output: padEqualizeLines(ctx.input, mode, length, ctx.params.padString || ctx.settings.defaultPadString || " "),
    };
  },
};

export const affixLinesCommand: CommandDefinition = {
  id: "textPowerTools.affixLines",
  cliName: "cmd-affix-lines",
  title: "Affix / Wrap Lines",
  category: "Format",
  kind: "transform",
  keywords: ["prefix", "suffix", "prepend", "append", "wrap", "quote", "affix"],
  parameters: [
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "prefix",
      requireInlineSelection: true,
      options: [
        { title: "Prefix only", value: "prefix" },
        { title: "Suffix only", value: "suffix" },
        { title: "Wrap (same text)", value: "both" },
        { title: "Wrap (prefix & suffix)", value: "wrap" },
      ],
    },
    { name: "prefix", label: "Text / Prefix", type: "text", required: true, placeholder: "Prefix or wrapper" },
    { name: "suffix", label: "Suffix (for Wrap mode)", type: "text", required: false, placeholder: "Closing text" },
  ],
  execute: (ctx) => {
    const mode = ctx.params.mode || "prefix";
    const text = ctx.params.prefix ?? "";
    const suffix = ctx.params.suffix ?? "";
    if (mode === "suffix") {
      return { output: affixLines(ctx.input, "", text) };
    }
    if (mode === "both") {
      return { output: affixLines(ctx.input, text, text) };
    }
    if (mode === "wrap") {
      return { output: affixLines(ctx.input, text, suffix) };
    }
    return { output: affixLines(ctx.input, text, "") };
  },
};

export const alignToSeparatorCommand: CommandDefinition = {
  id: "textPowerTools.alignToSeparator",
  cliName: "cmd-align-to-separator",
  title: "Align to Separator",
  category: "Format",
  kind: "transform",
  keywords: ["align", "separator", "equals", "colon", "columns", "indent"],
  parameters: [
    { name: "separator", label: "Separator", type: "text", required: true, placeholder: "= : =>" },
    {
      name: "occurrence",
      label: "Occurrence",
      type: "select",
      defaultValue: "first",
      options: [
        { title: "First occurrence", value: "first" },
        { title: "All occurrences", value: "all" },
      ],
    },
    {
      name: "padding",
      label: "Padding",
      type: "select",
      defaultValue: "padded",
      options: [
        { title: "Pad around separator", value: "padded" },
        { title: "Compact", value: "compact" },
      ],
    },
  ],
  execute: (ctx) => ({
    output: alignToSeparator(
      ctx.input,
      ctx.params.separator ?? "",
      ctx.params.occurrence === "all" ? "all" : "first",
      ctx.params.padding === "compact" ? "compact" : "padded",
    ),
  }),
};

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

export const FORMAT_COMMANDS: CommandDefinition[] = [
  commaizeNumbersCommand,
  formatContentAsTableCommand,
  toggleQuotesBracketsCommand,
  padEqualizeLinesCommand,
  affixLinesCommand,
  alignToSeparatorCommand,
  linesToListCommand,
];
