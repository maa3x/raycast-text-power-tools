import { parseIntParam } from "../params";
import { CommandDefinition } from "../types";
import { CountStatsMode, DeduplicateMode, countStats, deduplicateLines, keepRandomLines } from "../transforms/count";
import { InspectTextMode, inspectText } from "../transforms/inspectText";

export const countStatsCommand: CommandDefinition = {
  id: "textPowerTools.countStats",
  cliName: "cmd-count-stats",
  lineBased: false,
  title: "Count & Stats",
  category: "Count",
  kind: "transform",
  customView: "optionList",
  keywords: [
    "count",
    "stats",
    "statistics",
    "words",
    "lines",
    "characters",
    "graphemes",
    "bytes",
    "frequency",
    "occurrences",
    "duplicates",
  ],
  parameters: [
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "summary",
      requireInlineSelection: true,
      options: [
        { title: "Summary (lines, words, chars, bytes)", value: "summary" },
        { title: "Word count", value: "words" },
        { title: "Unique words (count + list)", value: "uniqueWords" },
        { title: "Line occurrences (all)", value: "lineOccurrences" },
        { title: "Line occurrences (adjacent)", value: "lineOccurrencesAdjacent" },
        { title: "Duplicate line counts", value: "duplicateLineCount" },
        { title: "Word frequency", value: "wordFrequency" },
        { title: "Character frequency", value: "charFrequency" },
      ],
    },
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
  ],
  execute: (ctx) =>
    countStats(ctx.input, {
      mode: (ctx.params.mode as CountStatsMode) || "summary",
      sensitivity: ctx.params.sensitivity === "insensitive" ? "insensitive" : "sensitive",
    }),
};

export const deduplicateLinesCommand: CommandDefinition = {
  id: "textPowerTools.deduplicateLines",
  cliName: "cmd-deduplicate-lines",
  lineBased: true,
  title: "Deduplicate Lines",
  category: "Count",
  kind: "transform",
  customView: "optionList",
  keywords: ["uniq", "dedupe", "duplicate", "unique", "adjacent", "remove", "keep"],
  parameters: [
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "removeAll",
      requireInlineSelection: true,
      options: [
        { title: "Remove all duplicates", value: "removeAll" },
        { title: "Remove adjacent duplicates", value: "removeAdjacent" },
        { title: "Keep only duplicate lines", value: "keepDuplicates" },
        { title: "Keep only adjacent duplicates", value: "keepDuplicatesAdjacent" },
        { title: "Keep only unique lines", value: "keepUniques" },
      ],
    },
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
  ],
  execute: (ctx) => ({
    output: deduplicateLines(ctx.input, {
      mode: (ctx.params.mode as DeduplicateMode) || "removeAll",
      sensitivity: ctx.params.sensitivity === "insensitive" ? "insensitive" : "sensitive",
    }),
  }),
};

export const keepRandomLinesCommand: CommandDefinition = {
  id: "textPowerTools.keepRandomLines",
  cliName: "cmd-keep-random-lines",
  lineBased: true,
  title: "Keep Random Lines",
  category: "Count",
  kind: "transform",
  keywords: ["sample", "random", "percentage", "lines"],
  parameters: [
    {
      name: "unit",
      label: "Unit",
      type: "select",
      defaultValue: "integer",
      options: [
        { title: "Number of lines", value: "integer" },
        { title: "Percentage (1–99%)", value: "percentage" },
      ],
    },
    { name: "amount", label: "Amount", type: "number", placeholder: "5 (or 50 for %)", required: false },
  ],
  execute: (ctx) => {
    const unit = ctx.params.unit === "percentage" ? "percentage" : "integer";
    const fallback = unit === "percentage" ? 50 : 5;
    return { output: keepRandomLines(ctx.input, parseIntParam(ctx.params.amount, fallback, "Amount"), unit) };
  },
};

export const inspectTextCommand: CommandDefinition = {
  id: "textPowerTools.inspectText",
  cliName: "cmd-inspect-text",
  lineBased: false,
  title: "Inspect Text & Invisible Chars",
  category: "Count",
  kind: "transform",
  customView: "optionList",
  keywords: [
    "inspect",
    "unicode",
    "invisible",
    "zero-width",
    "zwsp",
    "bom",
    "nbsp",
    "homoglyph",
    "codepoint",
    "bytes",
    "debug",
  ],
  parameters: [
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "summary",
      options: [
        { title: "Summary & suspicious chars audit", value: "summary" },
        { title: "Code points & UTF-8 bytes table", value: "codePoints" },
        { title: "Reveal / escape invisible chars", value: "escapeInvisibles" },
      ],
    },
  ],
  execute: (ctx) => {
    const mode: InspectTextMode =
      ctx.params.mode === "codePoints" || ctx.params.mode === "escapeInvisibles" ? ctx.params.mode : "summary";
    return inspectText(ctx.input, mode);
  },
};

export const COUNT_COMMANDS: CommandDefinition[] = [
  countStatsCommand,
  deduplicateLinesCommand,
  keepRandomLinesCommand,
  inspectTextCommand,
];
