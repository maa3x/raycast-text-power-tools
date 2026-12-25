import { CommandDefinition } from "../types";
import { CaseTransformType, changeCaseLines, transformTextLines } from "../transforms/caseAndText";
import { FilterSourceType, FilterTarget, countOccurrences, extractInformation, filterLines } from "../transforms/filter";
import {
  affixLines,
  formatContentAsTable,
  joinEveryNLines,
  padLines,
  splitLinesByString,
  trimLines,
} from "../transforms/format";
import {
  keepOnly,
  keepRandomLines,
  removeAnsiEscapeCodes,
  removeControlCharacters,
  removeDuplicates,
  removeEmptyOrBlankLines,
  removeNewLines,
  repeatText,
  replaceNewLinesAndWhitespaceWithSingleSpace,
  replaceWhitespaceWithSingleSpace,
} from "../transforms/remove";
import { SortMethod, sortLines } from "../transforms/sort";

function parseIntParam(raw: string | undefined, fallback: number, label: string): number {
  const val = raw === undefined || raw === "" ? fallback : Number.parseInt(raw, 10);
  if (Number.isNaN(val)) {
    throw new Error(`${label} must be a valid integer.`);
  }
  return val;
}

export const TEXT_OPERATION_COMMANDS: CommandDefinition[] = [
  // ── FilterLines (3) ────────────────────────────────────────────────────────
  {
    id: "textPowerTools.filterLinesInclude",
    title: "Filter lines (include)",
    category: "FilterLines",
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
  },
  {
    id: "textPowerTools.filterLinesExclude",
    title: "Filter lines (exclude)",
    category: "FilterLines",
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
  },
  {
    id: "textPowerTools.clearFilterHistory",
    title: "Clear filter & extract history",
    category: "FilterLines",
    kind: "clearHistory",
    keywords: ["clear", "history", "reset"],
    historyKey: "history.filterText-string,history.filterText-regex,history.extractInfo-filter,history.extractInfo-replacement",
    execute: () => ({ output: "", message: "Cleared filter and extract history." }),
  },

  // ── ExtractInfo (2) ────────────────────────────────────────────────────────
  {
    id: "textPowerTools.extractInformation",
    title: "Extract info (regex)",
    category: "ExtractInfo",
    kind: "transform",
    keywords: ["regex", "extract", "capture", "replace"],
    parameters: [
      {
        name: "filter",
        label: "Filter Regex",
        type: "text",
        placeholder: "e.g. id=(\\d+)",
        required: true,
        historyKey: "history.extractInfo-filter",
      },
      {
        name: "replacement",
        label: "Replacement Rule",
        type: "text",
        placeholder: "e.g. $1",
        required: true,
        historyKey: "history.extractInfo-replacement",
      },
    ],
    execute: (ctx) =>
      extractInformation(ctx.input, ctx.params.filter ?? "", ctx.params.replacement ?? "", ctx.settings, false),
  },
  {
    id: "textPowerTools.countOccurrences",
    title: "Count occurrences",
    category: "ExtractInfo",
    kind: "transform",
    keywords: ["uniq", "count", "frequency", "occurrences", "adjacent"],
    parameters: [
      {
        name: "mode",
        label: "Mode",
        type: "select",
        defaultValue: "all",
        options: [
          { title: "All lines", value: "all" },
          { title: "Adjacent duplicates only", value: "adjacent" },
        ],
      },
    ],
    execute: (ctx) =>
      countOccurrences(ctx.input, { onlyAdjacent: ctx.params.mode === "adjacent", openInDetail: false }),
  },

  // ── Pad & Affix (2) ────────────────────────────────────────────────────────
  {
    id: "textPowerTools.padLines",
    title: "Pad lines",
    category: "Pad",
    kind: "transform",
    keywords: ["pad", "left", "right", "align"],
    parameters: [
      {
        name: "direction",
        label: "Direction",
        type: "select",
        defaultValue: "start",
        options: [
          { title: "Pad start (left)", value: "start" },
          { title: "Pad end (right)", value: "end" },
        ],
      },
      { name: "length", label: "Target Length", type: "number", required: true, placeholder: "10" },
      { name: "padString", label: "Pad String (optional)", type: "text", required: false, placeholder: "Default pad char" },
    ],
    execute: (ctx) => ({
      output: padLines(
        ctx.input,
        ctx.params.direction === "end" ? "end" : "start",
        parseIntParam(ctx.params.length, 0, "Pad length"),
        ctx.params.padString || ctx.settings.defaultPadString || " ",
      ),
    }),
  },
  {
    id: "textPowerTools.affixLines",
    title: "Affix / wrap lines",
    category: "Pad",
    kind: "transform",
    keywords: ["prefix", "suffix", "prepend", "append", "wrap", "quote", "affix"],
    parameters: [
      {
        name: "mode",
        label: "Mode",
        type: "select",
        defaultValue: "prefix",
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
  },

  // ── SeparateWords (1) ──────────────────────────────────────────────────────
  {
    id: "textPowerTools.separateWords",
    title: "Separate words",
    category: "SeparateWords",
    kind: "transform",
    keywords: ["split", "words", "space", "slash", "backslash", "path"],
    parameters: [
      {
        name: "separator",
        label: "Separator",
        type: "select",
        defaultValue: "space",
        options: [
          { title: "Spaces", value: "space" },
          { title: "Forward slashes (/)", value: "forwardSlash" },
          { title: "Backslashes (\\)", value: "backslash" },
        ],
      },
    ],
    execute: (ctx) => {
      const sep = ctx.params.separator || "space";
      const type: CaseTransformType =
        sep === "forwardSlash"
          ? "separateWithForwardSlashes"
          : sep === "backslash"
            ? "separateWithBackslashes"
            : "separateWithSpaces";
      return { output: changeCaseLines(ctx.input, type) };
    },
  },

  // ── Trim (1) ───────────────────────────────────────────────────────────────
  {
    id: "textPowerTools.trimLines",
    title: "Trim lines",
    category: "Trim",
    kind: "transform",
    keywords: ["trim", "leading", "trailing", "whitespace", "strip"],
    parameters: [
      {
        name: "direction",
        label: "Direction",
        type: "select",
        defaultValue: "both",
        options: [
          { title: "Start and end", value: "both" },
          { title: "Start only", value: "start" },
          { title: "End only", value: "end" },
        ],
      },
    ],
    execute: (ctx) => ({
      output: trimLines(ctx.input, (ctx.params.direction as "start" | "end" | "both") || "both"),
    }),
  },

  // ── FormatContentAsTable (1) ───────────────────────────────────────────────
  {
    id: "textPowerTools.formatContentAsTable",
    title: "Format as table",
    category: "FormatContentAsTable",
    kind: "transform",
    keywords: ["table", "align", "csv", "tsv", "pipe", "semicolon", "markdown"],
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
        ],
      },
    ],
    execute: (ctx) => {
      const raw = ctx.params.delimiter ?? "|";
      const delimiter = raw === "\\t" ? "\t" : raw;
      return { output: formatContentAsTable(ctx.input, delimiter, ctx.params.padding !== "compact") };
    },
  },

  // ── ChangeLetters (5) ──────────────────────────────────────────────────────
  {
    id: "textPowerTools.changeCase",
    title: "Change case",
    category: "ChangeLetters",
    kind: "transform",
    keywords: ["case", "camel", "pascal", "snake", "kebab", "dash", "constant", "dot", "title", "sentence", "sponge", "swap"],
    parameters: [
      {
        name: "caseType",
        label: "Target Case",
        type: "select",
        defaultValue: "camelCase",
        options: [
          { title: "camelCase", value: "camelCase" },
          { title: "PascalCase", value: "pascalCase" },
          { title: "snake_case", value: "snakeCase" },
          { title: "dash-case (kebab-case)", value: "dashCase" },
          { title: "CONSTANT_CASE", value: "constantCase" },
          { title: "dot.case", value: "dotCase" },
          { title: "Title Case", value: "titleCase" },
          { title: "Sentence case", value: "sentenceCase" },
          { title: "SpOnGe cAsE", value: "spongeCase" },
          { title: "sWAP cASE", value: "swapCase" },
        ],
      },
    ],
    execute: (ctx) => ({
      output: changeCaseLines(ctx.input, (ctx.params.caseType as CaseTransformType) || "camelCase"),
    }),
  },
  {
    id: "textPowerTools.unicodeNormalize",
    title: "Unicode normalize",
    category: "ChangeLetters",
    kind: "transform",
    keywords: ["unicode", "normalize", "nfc", "nfd", "nfkc", "nfkd"],
    parameters: [
      {
        name: "form",
        label: "Form",
        type: "select",
        defaultValue: "nfc",
        options: [
          { title: "NFC", value: "nfc" },
          { title: "NFD", value: "nfd" },
          { title: "NFKC", value: "nfkc" },
          { title: "NFKD", value: "nfkd" },
        ],
      },
    ],
    execute: (ctx) => ({
      output: transformTextLines(ctx.input, (ctx.params.form as "nfc" | "nfd" | "nfkc" | "nfkd") || "nfc"),
    }),
  },
  {
    id: "textPowerTools.reverseText",
    title: "Reverse text",
    category: "ChangeLetters",
    kind: "transform",
    keywords: ["reverse", "flip", "backwards"],
    execute: (ctx) => ({ output: transformTextLines(ctx.input, "reverse") }),
  },
  {
    id: "textPowerTools.latinize",
    title: "Latinize (remove diacritics)",
    category: "ChangeLetters",
    kind: "transform",
    keywords: ["latinize", "ascii", "accents", "diacritics"],
    execute: (ctx) => ({ output: transformTextLines(ctx.input, "latinize") }),
  },
  {
    id: "textPowerTools.slugify",
    title: "Slugify",
    category: "ChangeLetters",
    kind: "transform",
    keywords: ["slug", "url", "kebab"],
    execute: (ctx) => ({ output: transformTextLines(ctx.input, "slugify") }),
  },

  // ── Join & Split (2) ───────────────────────────────────────────────────────
  {
    id: "textPowerTools.joinLines",
    title: "Join every N lines",
    category: "Join",
    kind: "transform",
    keywords: ["join", "merge", "combine", "lines", "single"],
    parameters: [
      { name: "lineCount", label: "Lines per Group (blank or <2 = all)", type: "number", defaultValue: "", required: false },
      { name: "joinString", label: "Separator", type: "text", defaultValue: "", placeholder: "Space, comma, pipe...", required: false },
    ],
    execute: (ctx) => {
      const raw = ctx.params.lineCount?.trim() ?? "";
      const lineCount = raw === "" ? null : parseIntParam(raw, 0, "Line count");
      return {
        output: joinEveryNLines(ctx.input, lineCount, ctx.params.joinString ?? ""),
      };
    },
  },
  {
    id: "textPowerTools.splitLines",
    title: "Split lines by string",
    category: "Join",
    kind: "transform",
    keywords: ["split", "explode", "delimiter", "comma", "space", "pipe"],
    parameters: [
      { name: "splitString", label: "Split String", type: "text", defaultValue: ",", placeholder: ", ; | or space", required: false },
    ],
    execute: (ctx) => ({ output: splitLinesByString(ctx.input, ctx.params.splitString || ",") }),
  },

  // ── Sort (4) ───────────────────────────────────────────────────────────────
  {
    id: "textPowerTools.sortLines",
    title: "Sort lines",
    category: "Sort",
    kind: "transform",
    keywords: ["sort", "semver", "ip", "cidr", "decimal", "hex", "length", "word", "grapheme"],
    parameters: [
      {
        name: "method",
        label: "Sort Method",
        type: "select",
        defaultValue: "caseSensitive",
        options: [
          { title: "Case-sensitive", value: "caseSensitive" },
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
      ),
    }),
  },
  {
    id: "textPowerTools.sortLinesAtColumn",
    title: "Sort lines at column",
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
    execute: (ctx) => ({
      output: sortLines(
        ctx.input,
        ctx.params.sensitivity === "insensitive" ? "caseInsensitiveAtColumn" : "caseSensitiveAtColumn",
        ctx.params.direction === "descending" ? "descending" : "ascending",
        parseIntParam(ctx.params.column, 1, "Column"),
      ),
    }),
  },
  {
    id: "textPowerTools.shuffleLines",
    title: "Shuffle lines",
    category: "Sort",
    kind: "transform",
    keywords: ["random", "randomize", "shuffle"],
    execute: (ctx) => ({ output: sortLines(ctx.input, "shuffle", "ascending") }),
  },
  {
    id: "textPowerTools.reverseLines",
    title: "Reverse lines",
    category: "Sort",
    kind: "transform",
    keywords: ["reverse", "invert", "order"],
    execute: (ctx) => ({ output: sortLines(ctx.input, "reverse", "ascending") }),
  },

  // ── Selection (1) ──────────────────────────────────────────────────────────
  {
    id: "textPowerTools.repeatText",
    title: "Repeat text",
    category: "Selection",
    kind: "transform",
    keywords: ["duplicate", "repeat", "double", "multiply"],
    parameters: [{ name: "repeatCount", label: "Repeat Count (≥ 2)", type: "number", defaultValue: "2", required: false }],
    execute: (ctx) => ({ output: repeatText(ctx.input, parseIntParam(ctx.params.repeatCount, 2, "Repeat count")) }),
  },

  // ── Remove (6) ─────────────────────────────────────────────────────────────
  {
    id: "textPowerTools.removeDuplicates",
    title: "Remove duplicate lines",
    category: "Remove",
    kind: "transform",
    keywords: ["uniq", "dedupe", "unique", "adjacent"],
    parameters: [
      {
        name: "mode",
        label: "Mode",
        type: "select",
        defaultValue: "all",
        options: [
          { title: "All duplicates", value: "all" },
          { title: "Adjacent duplicates only", value: "adjacent" },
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
      output: removeDuplicates(ctx.input, {
        onlyAdjacent: ctx.params.mode === "adjacent",
        caseSensitive: ctx.params.sensitivity !== "insensitive",
      }),
    }),
  },
  {
    id: "textPowerTools.keepDuplicateOrUniqueLines",
    title: "Keep duplicates or unique lines",
    category: "Remove",
    kind: "transform",
    keywords: ["duplicates", "unique", "uniq", "keep"],
    parameters: [
      {
        name: "what",
        label: "Keep",
        type: "select",
        defaultValue: "duplicates",
        options: [
          { title: "Only duplicate lines", value: "duplicates" },
          { title: "Only adjacent duplicates", value: "duplicatesAdjacent" },
          { title: "Only unique lines (no duplicates)", value: "uniques" },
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
    execute: (ctx) => {
      const what = ctx.params.what || "duplicates";
      return {
        output: keepOnly(ctx.input, {
          what: what === "uniques" ? "uniques" : "duplicates",
          onlyAdjacent: what === "duplicatesAdjacent",
          caseSensitive: ctx.params.sensitivity !== "insensitive",
        }),
      };
    },
  },
  {
    id: "textPowerTools.removeEmptyOrBlankLines",
    title: "Remove empty / blank lines",
    category: "Remove",
    kind: "transform",
    keywords: ["empty", "blank", "surplus", "lines"],
    parameters: [
      {
        name: "type",
        label: "Line Type",
        type: "select",
        defaultValue: "empty",
        options: [
          { title: "Empty lines", value: "empty" },
          { title: "Blank lines (incl. whitespace)", value: "blank" },
        ],
      },
      {
        name: "mode",
        label: "Mode",
        type: "select",
        defaultValue: "all",
        options: [
          { title: "Remove all", value: "all" },
          { title: "Remove surplus only", value: "surplus" },
        ],
      },
    ],
    execute: (ctx) => ({
      output: removeEmptyOrBlankLines(ctx.input, {
        type: ctx.params.type === "blank" ? "blank" : "empty",
        onlySurplus: ctx.params.mode === "surplus",
      }),
    }),
  },
  {
    id: "textPowerTools.cleanWhitespace",
    title: "Clean whitespace & newlines",
    category: "Remove",
    kind: "transform",
    keywords: ["whitespace", "newlines", "collapse", "space"],
    parameters: [
      {
        name: "mode",
        label: "Action",
        type: "select",
        defaultValue: "collapseSpaces",
        options: [
          { title: "Replace whitespace with single space", value: "collapseSpaces" },
          { title: "Replace newlines & whitespace with space", value: "collapseAll" },
          { title: "Remove all whitespace characters", value: "removeWhitespace" },
          { title: "Remove new lines", value: "removeNewLines" },
          { title: "Trim lines and remove new lines", value: "trimAndRemoveNewLines" },
        ],
      },
    ],
    execute: (ctx) => {
      switch (ctx.params.mode) {
        case "removeWhitespace":
          return { output: transformTextLines(ctx.input, "removeWhitespace") };
        case "removeNewLines":
          return { output: removeNewLines(ctx.input, false) };
        case "trimAndRemoveNewLines":
          return { output: removeNewLines(ctx.input, true) };
        case "collapseAll":
          return { output: replaceNewLinesAndWhitespaceWithSingleSpace(ctx.input) };
        default:
          return { output: replaceWhitespaceWithSingleSpace(ctx.input) };
      }
    },
  },
  {
    id: "textPowerTools.keepRandomLines",
    title: "Keep random lines",
    category: "Remove",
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
      { name: "amount", label: "Amount", type: "number", defaultValue: "5", required: false },
    ],
    execute: (ctx) => {
      const unit = ctx.params.unit === "percentage" ? "percentage" : "integer";
      const fallback = unit === "percentage" ? 50 : 5;
      return { output: keepRandomLines(ctx.input, parseIntParam(ctx.params.amount, fallback, "Amount"), unit) };
    },
  },
  {
    id: "textPowerTools.stripSpecialCharacters",
    title: "Remove control / ANSI characters",
    category: "Remove",
    kind: "transform",
    keywords: ["ansi", "control", "color", "terminal", "strip", "sanitize"],
    parameters: [
      {
        name: "type",
        label: "Remove",
        type: "select",
        defaultValue: "both",
        options: [
          { title: "ANSI escape codes & control chars", value: "both" },
          { title: "ANSI escape codes only", value: "ansi" },
          { title: "Control characters only", value: "control" },
        ],
      },
    ],
    execute: (ctx) => {
      if (ctx.params.type === "ansi") {
        return { output: removeAnsiEscapeCodes(ctx.input) };
      }
      if (ctx.params.type === "control") {
        return { output: removeControlCharacters(ctx.input) };
      }
      return { output: removeControlCharacters(removeAnsiEscapeCodes(ctx.input)) };
    },
  },
];
