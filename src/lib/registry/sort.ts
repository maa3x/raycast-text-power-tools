import { parseIntParam } from "../params";
import { CommandDefinition } from "../types";
import { JsonSortIndent, SortMethod, WordSortMethod, sortJsonKeys, sortLineWords, sortLines } from "../transforms/sort";

export const sortLinesCommand: CommandDefinition = {
  id: "textPowerTools.sortLines",
  cliName: "cmd-sort-lines",
  title: "Sort Lines",
  category: "Sort",
  kind: "transform",
  customView: "optionList",
  keywords: ["sort", "alphabetical", "natural", "semver", "ip", "cidr", "decimal", "hex", "length", "word", "grapheme"],
  parameters: [
    {
      name: "method",
      label: "Sort Method",
      type: "select",
      defaultValue: "caseSensitive",
      requireInlineSelection: true,
      options: [
        { title: "Case-sensitive", value: "caseSensitive" },
        { title: "Alphabetical (case-insensitive)", value: "alphabeticalInsensitive" },
        { title: "Natural (numeric-aware)", value: "natural" },
        { title: "Length (case-sensitive)", value: "lengthCaseSensitive" },
        { title: "Length (case-insensitive)", value: "lengthCaseInsensitive" },
        { title: "Word count", value: "wordCount" },
        { title: "Grapheme count", value: "graphemeCount" },
        { title: "Last word", value: "lastWord" },
        { title: "Semver", value: "semver" },
        { title: "IP address / CIDR", value: "ipAddress" },
        { title: "Decimal value", value: "decimal" },
        { title: "Hexadecimal value", value: "hexadecimal" },
      ],
    },
    {
      name: "direction",
      label: "Direction",
      type: "select",
      defaultValue: "ascending",
      options: [
        { title: "Ascending", value: "ascending" },
        { title: "Descending", value: "descending" },
      ],
    },
  ],
  execute: (ctx) => ({
    output: sortLines(
      ctx.input,
      (ctx.params.method as SortMethod) || "caseSensitive",
      ctx.params.direction === "descending" ? "descending" : "ascending",
      1,
      ctx.settings.customLocale || undefined,
    ),
  }),
};

export const sortLinesAtColumnCommand: CommandDefinition = {
  id: "textPowerTools.sortLinesAtColumn",
  cliName: "cmd-sort-lines-at-column",
  title: "Sort Lines at Column",
  category: "Sort",
  kind: "transform",
  keywords: ["sort", "column"],
  parameters: [
    { name: "column", label: "Column (1-based)", type: "number", defaultValue: "1", required: false },
    {
      name: "sensitivity",
      label: "Case Sensitivity",
      type: "select",
      defaultValue: "sensitive",
      options: [
        { title: "Case-sensitive", value: "sensitive" },
        { title: "Case-insensitive", value: "insensitive" },
      ],
    },
    {
      name: "direction",
      label: "Direction",
      type: "select",
      defaultValue: "ascending",
      options: [
        { title: "Ascending", value: "ascending" },
        { title: "Descending", value: "descending" },
      ],
    },
  ],
  execute: (ctx) => {
    const column = parseIntParam(ctx.params.column, 1, "Column");
    if (column < 1) {
      throw new Error("Column must be a positive integer.");
    }
    return {
      output: sortLines(
        ctx.input,
        ctx.params.sensitivity === "insensitive" ? "caseInsensitiveAtColumn" : "caseSensitiveAtColumn",
        ctx.params.direction === "descending" ? "descending" : "ascending",
        column,
        ctx.settings.customLocale || undefined,
      ),
    };
  },
};

export const sortLineWordsCommand: CommandDefinition = {
  id: "textPowerTools.sortLineWords",
  cliName: "cmd-sort-line-words",
  title: "Sort Words in Lines",
  category: "Sort",
  kind: "transform",
  keywords: ["sort", "words", "tokens", "inline", "separator", "natural", "length"],
  parameters: [
    {
      name: "method",
      label: "Sort Method",
      type: "select",
      defaultValue: "alphabetical",
      options: [
        { title: "Alphabetical", value: "alphabetical" },
        { title: "Alphabetical (case-insensitive)", value: "alphabeticalInsensitive" },
        { title: "Natural (numeric-aware)", value: "natural" },
        { title: "Length", value: "length" },
      ],
    },
    {
      name: "direction",
      label: "Direction",
      type: "select",
      defaultValue: "ascending",
      options: [
        { title: "Ascending", value: "ascending" },
        { title: "Descending", value: "descending" },
      ],
    },
    {
      name: "separator",
      label: "Separator",
      type: "text",
      placeholder: "Whitespace (default)",
      required: false,
    },
  ],
  execute: (ctx) => ({
    output: sortLineWords(
      ctx.input,
      (ctx.params.method as WordSortMethod) || "alphabetical",
      ctx.params.direction === "descending" ? "descending" : "ascending",
      ctx.params.separator || undefined,
      ctx.settings.customLocale || undefined,
    ),
  }),
};

export const sortJsonKeysCommand: CommandDefinition = {
  id: "textPowerTools.sortJsonKeys",
  cliName: "cmd-sort-json-keys",
  lineBased: false,
  title: "Sort JSON Keys",
  category: "Sort",
  kind: "transform",
  customView: "optionList",
  keywords: ["sort", "json", "keys", "object", "recursive", "minify"],
  parameters: [
    {
      name: "direction",
      label: "Direction",
      type: "select",
      defaultValue: "ascending",
      options: [
        { title: "Ascending", value: "ascending" },
        { title: "Descending", value: "descending" },
      ],
    },
    {
      name: "indent",
      label: "Indentation",
      type: "select",
      defaultValue: "2",
      options: [
        { title: "2 spaces", value: "2" },
        { title: "4 spaces", value: "4" },
        { title: "Minify", value: "minify" },
      ],
    },
  ],
  execute: (ctx) => ({
    output: sortJsonKeys(
      ctx.input,
      ctx.params.direction === "descending" ? "descending" : "ascending",
      (ctx.params.indent as JsonSortIndent) || "2",
    ),
  }),
};

export const reverseLinesCommand: CommandDefinition = {
  id: "textPowerTools.reverseLines",
  cliName: "cmd-reverse-lines",
  title: "Reverse Lines",
  category: "Sort",
  kind: "transform",
  keywords: ["reverse", "invert", "order"],
  execute: (ctx) => ({ output: sortLines(ctx.input, "reverse", "ascending") }),
};

export const shuffleLinesCommand: CommandDefinition = {
  id: "textPowerTools.shuffleLines",
  cliName: "cmd-shuffle-lines",
  title: "Shuffle Lines",
  category: "Sort",
  kind: "transform",
  keywords: ["random", "randomize", "shuffle"],
  execute: (ctx) => ({ output: sortLines(ctx.input, "shuffle", "ascending") }),
};

export const SORT_COMMANDS: CommandDefinition[] = [
  sortLinesCommand,
  sortLinesAtColumnCommand,
  sortLineWordsCommand,
  sortJsonKeysCommand,
  reverseLinesCommand,
  shuffleLinesCommand,
];
