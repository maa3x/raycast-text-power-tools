import { parseIntParam, parseStrictDecimalBigInt } from "../params";
import { CommandDefinition } from "../types";
import {
  AdjustBase,
  ColorTarget,
  DateTimeTarget,
  EncodingMode,
  IndentationMode,
  LineEndingTarget,
  NumberArithmetic,
  NumberBase,
  RoundMode,
  ScientificDirection,
  SourceNumberBase,
  adjustNumbers,
  convertColor,
  convertDateTime,
  convertEncoding,
  convertIndentation,
  convertLineEndings,
  convertNumberBase,
  convertScientific,
  roundFloats,
} from "../transforms/convert";
import { HumanizeMode, humanizeText } from "../transforms/humanize";
import { JsonTransformMode, transformJsonTools } from "../transforms/jsonTools";
import { MarkdownToolMode, transformMarkdown } from "../transforms/markdownTools";
import {
  AbsoluteOutputFormat,
  RelativeOutputStyle,
  RelativeTimeDirection,
  convertRelativeTime,
} from "../transforms/relativeTime";

const ARITHMETIC_OPTIONS = [
  { title: "Arbitrary precision", value: "arbitrary" },
  { title: "8-bit", value: "8" },
  { title: "16-bit", value: "16" },
  { title: "32-bit", value: "32" },
  { title: "64-bit", value: "64" },
];

const SOURCE_BASE_OPTIONS = [
  { title: "Auto-detect", value: "auto" },
  { title: "Decimal (10)", value: "dec" },
  { title: "Hexadecimal (16)", value: "hex" },
  { title: "Octal (8)", value: "oct" },
  { title: "Binary (2)", value: "bin" },
  { title: "Roman (I–MMMCMXCIX)", value: "roman" },
];

const TARGET_BASE_OPTIONS = [
  { title: "Decimal (10)", value: "dec" },
  { title: "Hexadecimal (16)", value: "hex" },
  { title: "Octal (8)", value: "oct" },
  { title: "Binary (2)", value: "bin" },
  { title: "Roman (I–MMMCMXCIX)", value: "roman" },
];

function parseArithmetic(raw: string | undefined): NumberArithmetic | undefined {
  if (raw === "8" || raw === "16" || raw === "32" || raw === "64") {
    return Number(raw) as NumberArithmetic;
  }
  return undefined;
}

function parseSourceBase(raw: string | undefined): SourceNumberBase {
  if (raw === "dec" || raw === "hex" || raw === "oct" || raw === "bin" || raw === "roman") {
    return raw;
  }
  return "auto";
}

function parseTargetBase(raw: string | undefined): NumberBase {
  if (raw === "dec" || raw === "oct" || raw === "bin" || raw === "roman") {
    return raw;
  }
  return "hex";
}

function parseRoundMode(raw: string | undefined): RoundMode {
  if (raw === "floor" || raw === "ceil" || raw === "trunc" || raw === "fixed") {
    return raw;
  }
  return "round";
}

function parseDateTimeTarget(raw: string | undefined): DateTimeTarget {
  if (raw === "datetime" || raw === "unixSeconds" || raw === "unixMs" || raw === "utc" || raw === "local") {
    return raw;
  }
  return "iso";
}

function parseColorTarget(raw: string | undefined): ColorTarget {
  if (
    raw === "hex8" ||
    raw === "hex3" ||
    raw === "hex4" ||
    raw === "rgb" ||
    raw === "rgba" ||
    raw === "hsl" ||
    raw === "hsla"
  ) {
    return raw;
  }
  return "hex6";
}

function parseIndentationMode(raw: string | undefined): IndentationMode {
  if (raw === "spacesToTabs" || raw === "reindent") {
    return raw;
  }
  return "tabsToSpaces";
}

function parseLineEndingTarget(raw: string | undefined): LineEndingTarget {
  if (raw === "crlf" || raw === "cr") {
    return raw;
  }
  return "lf";
}

const ENCODING_MODES: readonly EncodingMode[] = [
  "toUtf8Hex",
  "fromUtf8Hex",
  "toUtf16LeHex",
  "fromUtf16LeHex",
  "toUtf16BeHex",
  "fromUtf16BeHex",
  "toBinaryBytes",
  "fromBinaryBytes",
  "toDecimalBytes",
  "fromDecimalBytes",
  "toLatin1Hex",
  "fromLatin1Hex",
  "fixMojibakeLatin1ToUtf8",
  "fixMojibakeUtf8ToLatin1",
];

function parseEncodingMode(raw: string | undefined): EncodingMode {
  if (raw && (ENCODING_MODES as readonly string[]).includes(raw)) {
    return raw as EncodingMode;
  }
  return "toUtf8Hex";
}

export const convertNumberBaseCommand: CommandDefinition = {
  id: "textPowerTools.convertNumberBase",
  cliName: "cmd-convert-number-base",
  title: "Convert Number Base",
  category: "Convert",
  kind: "transform",
  customView: "optionList",
  keywords: ["number", "base", "decimal", "hex", "hexadecimal", "octal", "binary", "roman", "convert"],
  parameters: [
    { name: "fromBase", label: "From Base", type: "select", defaultValue: "auto", options: SOURCE_BASE_OPTIONS },
    { name: "toBase", label: "To Base", type: "select", defaultValue: "hex", options: TARGET_BASE_OPTIONS },
    { name: "arithmetic", label: "Bit Width", type: "select", defaultValue: "arbitrary", options: ARITHMETIC_OPTIONS },
  ],
  execute: (ctx) =>
    convertNumberBase(ctx.input, {
      fromBase: parseSourceBase(ctx.params.fromBase),
      toBase: parseTargetBase(ctx.params.toBase),
      arithmetic: parseArithmetic(ctx.params.arithmetic),
      settings: ctx.settings,
    }),
};

export const adjustNumbersCommand: CommandDefinition = {
  id: "textPowerTools.adjustNumbers",
  cliName: "cmd-adjust-numbers",
  title: "Adjust Numbers (Increment / Decrement)",
  category: "Convert",
  kind: "transform",
  keywords: ["increase", "decrease", "increment", "decrement", "add", "subtract", "decimal", "hex", "math"],
  parameters: [
    {
      name: "base",
      label: "Base",
      type: "select",
      defaultValue: "decimal",
      options: [
        { title: "Decimal", value: "decimal" },
        { title: "Hexadecimal", value: "hex" },
      ],
    },
    { name: "increment", label: "Increment", type: "number", defaultValue: "1", required: false },
    { name: "arithmetic", label: "Bit Width", type: "select", defaultValue: "arbitrary", options: ARITHMETIC_OPTIONS },
  ],
  execute: (ctx) => {
    const base: AdjustBase = ctx.params.base === "hex" ? "hex" : "decimal";
    const increment = parseStrictDecimalBigInt(ctx.params.increment, "1", "Increment");
    return adjustNumbers(ctx.input, {
      base,
      increment,
      arithmetic: parseArithmetic(ctx.params.arithmetic),
      settings: ctx.settings,
    });
  },
};

export const roundFloatsCommand: CommandDefinition = {
  id: "textPowerTools.roundFloats",
  cliName: "cmd-round-floats",
  title: "Round Floating-Point Numbers",
  category: "Convert",
  kind: "transform",
  keywords: ["round", "floor", "ceil", "trunc", "fixed", "float", "decimal", "precision", "number"],
  parameters: [
    { name: "decimals", label: "Decimal Places", type: "number", defaultValue: "2", required: false },
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "round",
      options: [
        { title: "Round", value: "round" },
        { title: "Floor", value: "floor" },
        { title: "Ceil", value: "ceil" },
        { title: "Truncate", value: "trunc" },
        { title: "Fixed (pad zeros)", value: "fixed" },
      ],
    },
  ],
  execute: (ctx) =>
    roundFloats(ctx.input, parseIntParam(ctx.params.decimals, 2, "Decimal Places"), parseRoundMode(ctx.params.mode)),
};

export const convertScientificCommand: CommandDefinition = {
  id: "textPowerTools.convertScientific",
  cliName: "cmd-convert-scientific",
  title: "Convert Scientific Notation",
  category: "Convert",
  kind: "transform",
  keywords: ["scientific", "exponent", "notation", "decimal", "float", "engineering", "1e3"],
  parameters: [
    {
      name: "direction",
      label: "Direction",
      type: "select",
      defaultValue: "toDecimal",
      options: [
        { title: "Scientific → Decimal", value: "toDecimal" },
        { title: "Decimal → Scientific", value: "toScientific" },
      ],
    },
    {
      name: "precision",
      label: "Significant Digits (optional)",
      type: "number",
      placeholder: "Auto",
      required: false,
    },
  ],
  execute: (ctx) => {
    const direction: ScientificDirection = ctx.params.direction === "toScientific" ? "toScientific" : "toDecimal";
    const rawPrecision = ctx.params.precision?.trim() ?? "";
    const precision = rawPrecision === "" ? undefined : parseIntParam(rawPrecision, 6, "Significant Digits");
    return convertScientific(ctx.input, direction, precision);
  },
};

export const convertDateTimeCommand: CommandDefinition = {
  id: "textPowerTools.convertDateTime",
  cliName: "cmd-convert-date-time",
  title: "Convert Date / Timestamp",
  category: "Convert",
  kind: "transform",
  customView: "optionList",
  keywords: ["date", "time", "datetime", "timestamp", "unix", "epoch", "iso", "utc", "local", "convert"],
  parameters: [
    {
      name: "target",
      label: "Target Format",
      type: "select",
      defaultValue: "iso",
      options: [
        { title: "ISO 8601 (UTC)", value: "iso" },
        { title: "DateTime (YYYY-MM-DD HH:mm:ss UTC)", value: "datetime" },
        { title: "Unix Timestamp (seconds)", value: "unixSeconds" },
        { title: "Unix Timestamp (ms)", value: "unixMs" },
        { title: "UTC String", value: "utc" },
        { title: "Local Date/Time", value: "local" },
      ],
    },
  ],
  execute: (ctx) => convertDateTime(ctx.input, parseDateTimeTarget(ctx.params.target), ctx.settings),
};

export const convertColorCommand: CommandDefinition = {
  id: "textPowerTools.convertColor",
  cliName: "cmd-convert-color",
  title: "Convert Color Format",
  category: "Convert",
  kind: "transform",
  customView: "optionList",
  keywords: ["color", "colour", "hex", "rgb", "rgba", "hsl", "hsla", "css", "convert"],
  parameters: [
    {
      name: "target",
      label: "Target Format",
      type: "select",
      defaultValue: "hex6",
      options: [
        { title: "HEX (#rrggbb)", value: "hex6" },
        { title: "HEX8 (#rrggbbaa)", value: "hex8" },
        { title: "HEX3 (#rgb)", value: "hex3" },
        { title: "HEX4 (#rgba)", value: "hex4" },
        { title: "RGB", value: "rgb" },
        { title: "RGBA", value: "rgba" },
        { title: "HSL", value: "hsl" },
        { title: "HSLA", value: "hsla" },
      ],
    },
  ],
  execute: (ctx) => convertColor(ctx.input, parseColorTarget(ctx.params.target), ctx.settings),
};

export const convertIndentationCommand: CommandDefinition = {
  id: "textPowerTools.convertIndentation",
  cliName: "cmd-convert-indentation",
  title: "Convert Indentation",
  category: "Convert",
  kind: "transform",
  customView: "optionList",
  keywords: ["indent", "indentation", "tabs", "spaces", "reindent", "whitespace", "convert"],
  parameters: [
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "tabsToSpaces",
      options: [
        { title: "Tabs → Spaces", value: "tabsToSpaces" },
        { title: "Spaces → Tabs", value: "spacesToTabs" },
        { title: "Re-indent Spaces", value: "reindent" },
      ],
    },
    { name: "fromSize", label: "From Size", type: "number", defaultValue: "2", required: false },
    { name: "toSize", label: "To Size", type: "number", defaultValue: "4", required: false },
  ],
  execute: (ctx) =>
    convertIndentation(
      ctx.input,
      parseIndentationMode(ctx.params.mode),
      parseIntParam(ctx.params.fromSize, 2, "From Size"),
      parseIntParam(ctx.params.toSize, 4, "To Size"),
    ),
};

export const convertLineEndingsCommand: CommandDefinition = {
  id: "textPowerTools.convertLineEndings",
  cliName: "cmd-convert-line-endings",
  title: "Convert Line Endings",
  category: "Convert",
  kind: "transform",
  customView: "optionList",
  lineBased: false,
  keywords: ["line", "endings", "eol", "lf", "crlf", "cr", "windows", "unix", "mac"],
  parameters: [
    {
      name: "target",
      label: "Target Line Ending",
      type: "select",
      defaultValue: "lf",
      options: [
        { title: "LF (\\n — Unix/macOS)", value: "lf" },
        { title: "CRLF (\\r\\n — Windows)", value: "crlf" },
        { title: "CR (\\r — Classic Mac)", value: "cr" },
      ],
    },
  ],
  execute: (ctx) => convertLineEndings(ctx.input, parseLineEndingTarget(ctx.params.target)),
};

export const convertEncodingCommand: CommandDefinition = {
  id: "textPowerTools.convertEncoding",
  cliName: "cmd-convert-encoding",
  title: "Convert Character Encoding",
  category: "Convert",
  kind: "transform",
  customView: "optionList",
  lineBased: false,
  keywords: ["encoding", "utf8", "utf16", "latin1", "hex", "binary", "bytes", "decimal", "mojibake"],
  parameters: [
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "toUtf8Hex",
      options: [
        { title: "Text → UTF-8 Hex", value: "toUtf8Hex" },
        { title: "UTF-8 Hex → Text", value: "fromUtf8Hex" },
        { title: "Text → UTF-16LE Hex", value: "toUtf16LeHex" },
        { title: "UTF-16LE Hex → Text", value: "fromUtf16LeHex" },
        { title: "Text → UTF-16BE Hex", value: "toUtf16BeHex" },
        { title: "UTF-16BE Hex → Text", value: "fromUtf16BeHex" },
        { title: "Text → Binary Bytes", value: "toBinaryBytes" },
        { title: "Binary Bytes → Text", value: "fromBinaryBytes" },
        { title: "Text → Decimal Bytes", value: "toDecimalBytes" },
        { title: "Decimal Bytes → Text", value: "fromDecimalBytes" },
        { title: "Text → Latin-1 Hex", value: "toLatin1Hex" },
        { title: "Latin-1 Hex → Text", value: "fromLatin1Hex" },
        { title: "Fix Mojibake (Latin-1 → UTF-8)", value: "fixMojibakeLatin1ToUtf8" },
        { title: "Fix Mojibake (UTF-8 → Latin-1)", value: "fixMojibakeUtf8ToLatin1" },
      ],
    },
  ],
  execute: (ctx) => convertEncoding(ctx.input, parseEncodingMode(ctx.params.mode), ctx.settings),
};

const HUMANIZE_MODES: readonly HumanizeMode[] = [
  "auto",
  "bytesBinary",
  "bytesDecimal",
  "duration",
  "durationShort",
  "numberShort",
  "numberLong",
  "ordinal",
  "numberWords",
  "list",
  "cron",
];

function parseHumanizeMode(raw: string | undefined): HumanizeMode {
  if (raw && (HUMANIZE_MODES as readonly string[]).includes(raw)) {
    return raw as HumanizeMode;
  }
  return "auto";
}

function parseRelativeTimeDirection(raw: string | undefined): RelativeTimeDirection {
  if (raw === "toAbsolute" || raw === "toRelative") {
    return raw;
  }
  return "auto";
}

function parseAbsoluteOutputFormat(raw: string | undefined): AbsoluteOutputFormat {
  if (raw === "time" || raw === "date" || raw === "datetime" || raw === "iso" || raw === "unixSeconds") {
    return raw;
  }
  return "smart";
}

function parseRelativeOutputStyle(raw: string | undefined): RelativeOutputStyle {
  if (raw === "natural" || raw === "detailed") {
    return raw;
  }
  return "descriptive";
}

export const humanizeCommand: CommandDefinition = {
  id: "textPowerTools.humanize",
  cliName: "cmd-humanize",
  title: "Humanize (Bytes, Time, Numbers)",
  category: "Convert",
  kind: "transform",
  customView: "optionList",
  keywords: [
    "humanize",
    "bytes",
    "size",
    "mib",
    "duration",
    "time",
    "ms",
    "ordinal",
    "words",
    "number",
    "readable",
    "cron",
  ],
  parameters: [
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "auto",
      options: [
        { title: "Auto-detect", value: "auto" },
        { title: "Byte Size (Binary: KiB / MiB / GiB)", value: "bytesBinary" },
        { title: "Byte Size (Decimal: KB / MB / GB)", value: "bytesDecimal" },
        { title: "Duration (Long: 2 days 4 hours)", value: "duration" },
        { title: "Duration (Compact: 2d 4h 25m)", value: "durationShort" },
        { title: "Compact Number (1.23M)", value: "numberShort" },
        { title: "Long Number (1.23 million)", value: "numberLong" },
        { title: "Ordinal (1st, 2nd, 3rd)", value: "ordinal" },
        { title: "Number to Words", value: "numberWords" },
        { title: "Humanize List (a, b, and c)", value: "list" },
        { title: "Cron Expression (*/15 9-17 * * 1-5)", value: "cron" },
      ],
    },
    { name: "decimals", label: "Decimal Places", type: "number", defaultValue: "2", required: false },
  ],
  execute: (ctx) =>
    humanizeText(
      ctx.input,
      parseHumanizeMode(ctx.params.mode),
      parseIntParam(ctx.params.decimals, 2, "Decimal Places"),
    ),
};

export const relativeTimeCommand: CommandDefinition = {
  id: "textPowerTools.relativeTime",
  cliName: "cmd-relative-time",
  title: "Relative ↔ Absolute Time",
  category: "Convert",
  kind: "transform",
  customView: "optionList",
  keywords: ["relative", "absolute", "time", "date", "ago", "later", "countdown", "from", "now", "when", "convert"],
  parameters: [
    {
      name: "direction",
      label: "Direction",
      type: "select",
      defaultValue: "auto",
      options: [
        { title: "Auto-detect", value: "auto" },
        { title: "Relative → Absolute", value: "toAbsolute" },
        { title: "Absolute → Relative", value: "toRelative" },
      ],
    },
    {
      name: "format",
      label: "Absolute Format",
      type: "select",
      defaultValue: "smart",
      options: [
        { title: "Smart (Time if today)", value: "smart" },
        { title: "Time (10:54 PM)", value: "time" },
        { title: "Date (Mar 31, 2027)", value: "date" },
        { title: "Date & Time (YYYY-MM-DD HH:mm:ss)", value: "datetime" },
        { title: "ISO 8601", value: "iso" },
        { title: "Unix Timestamp (s)", value: "unixSeconds" },
      ],
    },
    {
      name: "style",
      label: "Relative Style",
      type: "select",
      defaultValue: "descriptive",
      options: [
        { title: "Descriptive (94 days later / 1 hour ago)", value: "descriptive" },
        { title: "Natural (in 94 days / yesterday)", value: "natural" },
        { title: "Detailed (2 hours 15 minutes ago)", value: "detailed" },
      ],
    },
  ],
  execute: (ctx) =>
    convertRelativeTime(ctx.input, {
      direction: parseRelativeTimeDirection(ctx.params.direction),
      format: parseAbsoluteOutputFormat(ctx.params.format),
      style: parseRelativeOutputStyle(ctx.params.style),
      settings: ctx.settings,
    }),
};

const JSON_TRANSFORM_MODES: readonly JsonTransformMode[] = [
  "flatten",
  "unflatten",
  "jsonToCsv",
  "csvToJson",
  "jsonToTypeScript",
];

function parseJsonTransformMode(raw: string | undefined): JsonTransformMode {
  if (raw && (JSON_TRANSFORM_MODES as readonly string[]).includes(raw)) {
    return raw as JsonTransformMode;
  }
  return "flatten";
}

const MARKDOWN_TOOL_MODES: readonly MarkdownToolMode[] = [
  "mdToHtml",
  "htmlToMd",
  "stripMarkdown",
  "extractLinks",
  "extractCodeBlocks",
];

function parseMarkdownToolMode(raw: string | undefined): MarkdownToolMode {
  if (raw && (MARKDOWN_TOOL_MODES as readonly string[]).includes(raw)) {
    return raw as MarkdownToolMode;
  }
  return "mdToHtml";
}

export const jsonTransformCommand: CommandDefinition = {
  id: "textPowerTools.jsonTransform",
  cliName: "cmd-json-transform",
  title: "JSON Power Tools",
  category: "Convert",
  kind: "transform",
  lineBased: false,
  customView: "optionList",
  keywords: ["json", "flatten", "unflatten", "csv", "typescript", "interface", "schema", "convert", "table"],
  parameters: [
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "flatten",
      options: [
        { title: "Flatten (Dot-Notation)", value: "flatten" },
        { title: "Unflatten (Nested JSON)", value: "unflatten" },
        { title: "JSON → CSV", value: "jsonToCsv" },
        { title: "CSV → JSON", value: "csvToJson" },
        { title: "JSON → TypeScript Interface", value: "jsonToTypeScript" },
      ],
    },
  ],
  execute: (ctx) => transformJsonTools(ctx.input, parseJsonTransformMode(ctx.params.mode)),
};

export const markdownToolsCommand: CommandDefinition = {
  id: "textPowerTools.markdownTools",
  cliName: "cmd-markdown-tools",
  title: "Markdown Tools",
  category: "Convert",
  kind: "transform",
  lineBased: false,
  customView: "optionList",
  keywords: ["markdown", "md", "html", "strip", "links", "code", "blocks", "extract", "convert"],
  parameters: [
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "mdToHtml",
      options: [
        { title: "Markdown → HTML", value: "mdToHtml" },
        { title: "HTML → Markdown", value: "htmlToMd" },
        { title: "Strip Markdown (Plain Text)", value: "stripMarkdown" },
        { title: "Extract Links", value: "extractLinks" },
        { title: "Extract Code Blocks", value: "extractCodeBlocks" },
      ],
    },
  ],
  execute: (ctx) => transformMarkdown(ctx.input, parseMarkdownToolMode(ctx.params.mode)),
};

export const CONVERT_COMMANDS: CommandDefinition[] = [
  convertNumberBaseCommand,
  adjustNumbersCommand,
  roundFloatsCommand,
  convertScientificCommand,
  convertDateTimeCommand,
  convertColorCommand,
  convertIndentationCommand,
  convertLineEndingsCommand,
  convertEncodingCommand,
  humanizeCommand,
  relativeTimeCommand,
  jsonTransformCommand,
  markdownToolsCommand,
];
