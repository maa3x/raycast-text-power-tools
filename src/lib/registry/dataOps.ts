import { CommandDefinition } from "../types";
import { Continent } from "../continents";
import { transformTextLines } from "../transforms/caseAndText";
import { EncodingType, modifyEncoding } from "../transforms/encode";
import {
  CHAR_TABLES,
  FAKE_LOCALES,
  STANDARD_SEQUENCES,
  generateFakeNames,
  generateGuids,
  generateLoremIpsum,
  generateNumberSequence,
  generateRandomCharWords,
  generateRandomCoordinates,
  generateRandomFromList,
  generateRandomIps,
  generateRandomNumbersFromRange,
  getDayNames,
  getHexCharTable,
  getMonthNames,
  insertFact,
  insertLineNumbers,
  repeatSequence,
  spreadPaste,
} from "../transforms/generate";
import { NumberArithmetic, commaizeNumbers, convertNumbers } from "../transforms/numbers";

const ARITHMETIC_OPTIONS = [
  { title: "Arbitrary precision", value: "arbitrary" },
  { title: "8-bit", value: "8" },
  { title: "16-bit", value: "16" },
  { title: "32-bit", value: "32" },
  { title: "64-bit", value: "64" },
];

const DIRECTION_OPTIONS = [
  { title: "Encode", value: "encode" },
  { title: "Decode", value: "decode" },
];

const SCOPE_OPTIONS_WHOLE_DEFAULT = [
  { title: "Whole text", value: "whole" },
  { title: "Each line", value: "eachLine" },
];

const SCOPE_OPTIONS_LINE_DEFAULT = [
  { title: "Each line", value: "eachLine" },
  { title: "Whole text", value: "whole" },
];

function parseCount(raw: string | undefined, fallback = 5): number {
  const n = raw === undefined || raw === "" ? fallback : Number.parseInt(raw, 10);
  if (Number.isNaN(n) || n < 1) {
    throw new Error("Count must be a positive integer.");
  }
  return n;
}

function parseArithmetic(raw: string | undefined): NumberArithmetic | undefined {
  if (raw === "8" || raw === "16" || raw === "32" || raw === "64") {
    return Number(raw) as NumberArithmetic;
  }
  return undefined;
}

function parseBigIntParam(raw: string | undefined): bigint {
  const valStr = raw === undefined || raw.trim() === "" ? "1" : raw.trim();
  let val: bigint;
  try {
    val = BigInt(valStr);
  } catch {
    throw new Error("Increment must be a valid integer.");
  }
  if (val === 0n) {
    throw new Error("Increment cannot be 0.");
  }
  return val;
}

function parseStartIncrement(rawStart: string | undefined, rawInc: string | undefined, radix: 10 | 16) {
  const start = Number.parseInt(rawStart || "1", radix);
  const inc = Number.parseInt(rawInc || "1", radix);
  if (Number.isNaN(start)) {
    throw new Error("Starting number is not valid.");
  }
  if (Number.isNaN(inc) || inc === 0) {
    throw new Error("Increment must be a non-zero number.");
  }
  return { start, inc };
}

function parseLengthRange(raw: string | undefined): { min: number; max: number } {
  const text = (raw || "8").trim();
  const rangeMatch = /^(\d+)\s*-\s*(\d+)$/.exec(text);
  if (rangeMatch) {
    return { min: Number.parseInt(rangeMatch[1], 10), max: Number.parseInt(rangeMatch[2], 10) };
  }
  const single = Number.parseInt(text, 10);
  if (Number.isNaN(single) || single < 1) {
    throw new Error("Length must be a positive integer or range like 4-12.");
  }
  return { min: single, max: single };
}

export const DATA_OPERATION_COMMANDS: CommandDefinition[] = [
  // ── GenerateFakeData (10) ──────────────────────────────────────────────────
  {
    id: "textPowerTools.generateFakeData",
    title: "Generate fake names",
    category: "GenerateFakeData",
    kind: "generate",
    keywords: ["faker", "fake", "name", "person"],
    parameters: [
      {
        name: "dataType",
        label: "Data Type",
        type: "select",
        defaultValue: "fullName",
        options: [
          { title: "Full Names", value: "fullName" },
          { title: "First Names", value: "firstName" },
          { title: "Last Names", value: "lastName" },
        ],
      },
      { name: "locale", label: "Locale", type: "select", defaultValue: "en", options: FAKE_LOCALES },
      { name: "count", label: "Count", type: "number", defaultValue: "5", required: false },
    ],
    execute: (ctx) => ({
      output: generateFakeNames(
        (ctx.params.dataType as "firstName" | "lastName" | "fullName") || "fullName",
        ctx.params.locale || "en",
        parseCount(ctx.params.count),
      ),
    }),
  },
  {
    id: "textPowerTools.generateRandomFromList",
    title: "Generate random from list",
    category: "GenerateFakeData",
    kind: "generate",
    keywords: ["random", "choice", "pick", "list"],
    parameters: [
      {
        name: "items",
        label: "Comma-separated Items",
        type: "text",
        placeholder: "foo, bar, baz",
        required: true,
        historyKey: "history.generateItems-fromRandomUserInput",
      },
      { name: "count", label: "Count", type: "number", defaultValue: "5", required: false },
    ],
    execute: (ctx) => ({
      output: generateRandomFromList(ctx.params.items ?? "", parseCount(ctx.params.count)),
    }),
  },
  {
    id: "textPowerTools.generateRandomDecimalFromRange",
    title: "Generate random decimal from range",
    category: "GenerateFakeData",
    kind: "generate",
    keywords: ["random", "number", "decimal", "range"],
    parameters: [
      { name: "rangeStart", label: "Range Start", type: "number", defaultValue: "1", required: false },
      { name: "rangeEnd", label: "Range End", type: "number", defaultValue: "100", required: false },
      { name: "count", label: "Count", type: "number", defaultValue: "5", required: false },
    ],
    execute: (ctx) => ({
      output: generateRandomNumbersFromRange(
        "decimal",
        false,
        Number.parseInt(ctx.params.rangeStart || "1", 10),
        Number.parseInt(ctx.params.rangeEnd || "100", 10),
        parseCount(ctx.params.count),
        ctx.settings,
      ),
    }),
  },
  {
    id: "textPowerTools.generateRandomHexFromRange",
    title: "Generate random hex from range",
    category: "GenerateFakeData",
    kind: "generate",
    keywords: ["random", "number", "hex", "range"],
    parameters: [
      { name: "rangeStart", label: "Range Start (hex)", type: "text", defaultValue: "1", required: false },
      { name: "rangeEnd", label: "Range End (hex)", type: "text", defaultValue: "ff", required: false },
      { name: "count", label: "Count", type: "number", defaultValue: "5", required: false },
    ],
    execute: (ctx) => ({
      output: generateRandomNumbersFromRange(
        "hexadecimal",
        false,
        Number.parseInt(ctx.params.rangeStart || "1", 16),
        Number.parseInt(ctx.params.rangeEnd || "ff", 16),
        parseCount(ctx.params.count),
        ctx.settings,
      ),
    }),
  },
  {
    id: "textPowerTools.generateRandomRealFromRange",
    title: "Generate random real from range",
    category: "GenerateFakeData",
    kind: "generate",
    keywords: ["random", "number", "float", "real", "range"],
    parameters: [
      { name: "rangeStart", label: "Range Start", type: "text", defaultValue: "0", required: false },
      { name: "rangeEnd", label: "Range End", type: "text", defaultValue: "1", required: false },
      { name: "count", label: "Count", type: "number", defaultValue: "5", required: false },
    ],
    execute: (ctx) => ({
      output: generateRandomNumbersFromRange(
        "decimal",
        true,
        Number.parseFloat(ctx.params.rangeStart || "0"),
        Number.parseFloat(ctx.params.rangeEnd || "1"),
        parseCount(ctx.params.count),
        ctx.settings,
      ),
    }),
  },
  {
    id: "textPowerTools.generateRandomString",
    title: "Generate random string",
    category: "GenerateFakeData",
    kind: "generate",
    keywords: ["random", "word", "string", "password", "token", "hex", "ascii"],
    parameters: [
      {
        name: "charset",
        label: "Character Set",
        type: "select",
        defaultValue: "alphanumeric",
        options: [
          { title: "Alphanumeric (a-z A-Z 0-9)", value: "alphanumeric" },
          { title: "Lowercase letters", value: "lowercase" },
          { title: "Uppercase letters", value: "uppercase" },
          { title: "All letters", value: "letters" },
          { title: "ASCII printable", value: "ascii" },
          { title: "Decimal digits", value: "decimal" },
          { title: "Hex characters", value: "hex" },
        ],
      },
      { name: "length", label: "Length (e.g. 8 or 4-12)", type: "text", defaultValue: "8", required: false },
      { name: "count", label: "Count", type: "number", defaultValue: "5", required: false },
    ],
    execute: (ctx) => {
      const { min, max } = parseLengthRange(ctx.params.length);
      const charset = ctx.params.charset || "alphanumeric";
      const table =
        charset === "hex"
          ? getHexCharTable(ctx.settings)
          : CHAR_TABLES[charset as keyof typeof CHAR_TABLES] ?? CHAR_TABLES.alphanumeric;
      return { output: generateRandomCharWords(table, min, max, parseCount(ctx.params.count)) };
    },
  },
  {
    id: "textPowerTools.generateGuids",
    title: "Generate GUIDs / UUIDs",
    category: "GenerateFakeData",
    kind: "generate",
    keywords: ["uuid", "guid", "id", "v4"],
    parameters: [
      {
        name: "format",
        label: "Format",
        type: "select",
        defaultValue: "withDash",
        options: [
          { title: "With dash", value: "withDash" },
          { title: "No dash", value: "noDash" },
        ],
      },
      { name: "count", label: "Count", type: "number", defaultValue: "1", required: false },
    ],
    execute: (ctx) => ({
      output: generateGuids(ctx.params.format === "noDash" ? "noDash" : "withDash", parseCount(ctx.params.count, 1)),
    }),
  },
  {
    id: "textPowerTools.generateRandomIps",
    title: "Generate random IP addresses",
    category: "GenerateFakeData",
    kind: "generate",
    keywords: ["ip", "ipv4", "ipv6", "network"],
    parameters: [
      {
        name: "type",
        label: "IP Version",
        type: "select",
        defaultValue: "ipv4",
        options: [
          { title: "IPv4", value: "ipv4" },
          { title: "IPv6", value: "ipv6" },
        ],
      },
      { name: "count", label: "Count", type: "number", defaultValue: "5", required: false },
    ],
    execute: (ctx) => ({
      output: generateRandomIps(ctx.params.type === "ipv6" ? "ipv6" : "ipv4", parseCount(ctx.params.count)),
    }),
  },
  {
    id: "textPowerTools.generateRandomCoordinates",
    title: "Generate random coordinates",
    category: "GenerateFakeData",
    kind: "generate",
    keywords: ["gps", "lat", "lon", "coordinates", "wgs84"],
    parameters: [
      {
        name: "region",
        label: "Region",
        type: "select",
        defaultValue: "global",
        options: [
          { title: "Global", value: "global" },
          { title: "Europe", value: "Europe" },
          { title: "North America", value: "NorthAmerica" },
          { title: "Asia", value: "Asia" },
        ],
      },
      { name: "count", label: "Count", type: "number", defaultValue: "5", required: false },
    ],
    execute: (ctx) => {
      const region = ctx.params.region;
      const continent = region && region !== "global" ? (region as Continent) : undefined;
      return { output: generateRandomCoordinates(continent, parseCount(ctx.params.count)) };
    },
  },
  {
    id: "textPowerTools.generateLoremIpsum",
    title: "Generate Lorem ipsum",
    category: "GenerateFakeData",
    kind: "generate",
    keywords: ["lorem", "ipsum", "placeholder", "sentence", "paragraph"],
    parameters: [
      {
        name: "kind",
        label: "Type",
        type: "select",
        defaultValue: "paragraph",
        options: [
          { title: "Paragraph(s)", value: "paragraph" },
          { title: "Sentence(s)", value: "sentence" },
        ],
      },
      { name: "count", label: "Count", type: "number", defaultValue: "1", required: false },
    ],
    execute: (ctx) => ({
      output: generateLoremIpsum(
        ctx.params.kind === "sentence" ? "sentence" : "paragraph",
        parseCount(ctx.params.count, 1),
        ctx.settings,
      ),
    }),
  },

  // ── InsertFacts (2) ────────────────────────────────────────────────────────
  {
    id: "textPowerTools.insertDateTime",
    title: "Insert date / time",
    category: "InsertFacts",
    kind: "generate",
    keywords: ["date", "time", "timestamp", "utc", "unix", "iso"],
    parameters: [
      {
        name: "kind",
        label: "Format",
        type: "select",
        defaultValue: "utcTimestamp",
        options: [
          { title: "UTC ISO timestamp", value: "utcTimestamp" },
          { title: "Unix timestamp (seconds)", value: "unixTimestamp" },
          { title: "Date (en-US)", value: "date" },
          { title: "Local date", value: "localDate" },
          { title: "Time (en-US)", value: "time" },
          { title: "Local time", value: "localTime" },
          { title: "Timestamp (en-US)", value: "timestamp" },
          { title: "Local timestamp", value: "localTimestamp" },
        ],
      },
    ],
    execute: (ctx) => ({
      output: insertFact(
        (ctx.params.kind as
          | "date"
          | "localDate"
          | "time"
          | "localTime"
          | "timestamp"
          | "localTimestamp"
          | "utcTimestamp"
          | "unixTimestamp") || "utcTimestamp",
        ctx.settings,
      ),
    }),
  },

  // ── InsertNumbers (3) ──────────────────────────────────────────────────────
  {
    id: "textPowerTools.insertDecimalSequence",
    title: "Insert decimal number sequence",
    category: "InsertNumbers",
    kind: "generate",
    keywords: ["numbers", "sequence", "decimal", "counter"],
    parameters: [
      { name: "start", label: "Start", type: "number", defaultValue: "1", required: false },
      { name: "increment", label: "Increment", type: "number", defaultValue: "1", required: false },
      { name: "count", label: "Count", type: "number", defaultValue: "10", required: false },
    ],
    execute: (ctx) => {
      const { start, inc } = parseStartIncrement(ctx.params.start, ctx.params.increment, 10);
      return { output: generateNumberSequence("decimal", start, inc, parseCount(ctx.params.count, 10), ctx.settings) };
    },
  },
  {
    id: "textPowerTools.insertHexSequence",
    title: "Insert hex number sequence",
    category: "InsertNumbers",
    kind: "generate",
    keywords: ["numbers", "sequence", "hex", "hexadecimal"],
    parameters: [
      { name: "start", label: "Start (hex)", type: "text", defaultValue: "1", required: false },
      { name: "increment", label: "Increment (hex)", type: "text", defaultValue: "1", required: false },
      { name: "count", label: "Count", type: "number", defaultValue: "16", required: false },
    ],
    execute: (ctx) => {
      const { start, inc } = parseStartIncrement(ctx.params.start, ctx.params.increment, 16);
      return {
        output: generateNumberSequence("hexadecimal", start, inc, parseCount(ctx.params.count, 16), ctx.settings),
      };
    },
  },
  {
    id: "textPowerTools.insertRomanSequence",
    title: "Insert Roman numeral sequence",
    category: "InsertNumbers",
    kind: "generate",
    keywords: ["numbers", "sequence", "roman"],
    parameters: [
      { name: "start", label: "Start", type: "number", defaultValue: "1", required: false },
      { name: "increment", label: "Increment", type: "number", defaultValue: "1", required: false },
      { name: "count", label: "Count", type: "number", defaultValue: "10", required: false },
    ],
    execute: (ctx) => {
      const { start, inc } = parseStartIncrement(ctx.params.start, ctx.params.increment, 10);
      return { output: generateNumberSequence("roman", start, inc, parseCount(ctx.params.count, 10), ctx.settings) };
    },
  },

  // ── InsertLineNumbers (1) ──────────────────────────────────────────────────
  {
    id: "textPowerTools.insertLineNumbers",
    title: "Insert line numbers",
    category: "InsertLineNumbers",
    kind: "transform",
    keywords: ["line", "numbers", "pad", "prefix"],
    parameters: [
      {
        name: "style",
        label: "Style",
        type: "select",
        defaultValue: "plain",
        options: [
          { title: "Plain (1, 2, 3...)", value: "plain" },
          { title: "Zero-padded (01, 02, ...)", value: "padded" },
        ],
      },
    ],
    execute: (ctx) => ({ output: insertLineNumbers(ctx.input, ctx.params.style === "padded") }),
  },

  // ── InsertSeries (1) ───────────────────────────────────────────────────────
  {
    id: "textPowerTools.insertSequence",
    title: "Insert predefined sequence",
    category: "InsertSeries",
    kind: "generate",
    keywords: ["sequence", "letters", "greek", "nato", "months", "days"],
    parameters: [
      {
        name: "sequence",
        label: "Sequence",
        type: "select",
        defaultValue: "lowercaseLetters",
        options: [
          { title: "Lowercase letters (a–z)", value: "lowercaseLetters" },
          { title: "Uppercase letters (A–Z)", value: "uppercaseLetters" },
          { title: "Lowercase Greek (α–ω)", value: "lowercaseGreek" },
          { title: "Uppercase Greek (Α–Ω)", value: "uppercaseGreek" },
          { title: "NATO phonetic alphabet", value: "natoPhonetic" },
          { title: "English month names (long)", value: "monthsLongEn" },
          { title: "English month names (short)", value: "monthsShortEn" },
          { title: "Locale month names (long)", value: "monthsLongLocal" },
          { title: "Locale month names (short)", value: "monthsShortLocal" },
          { title: "English day names (long)", value: "daysLongEn" },
          { title: "English day names (short)", value: "daysShortEn" },
          { title: "Locale day names (long)", value: "daysLongLocal" },
          { title: "Locale day names (short)", value: "daysShortLocal" },
        ],
      },
      { name: "count", label: "Count (blank = full)", type: "number", defaultValue: "", required: false },
    ],
    execute: (ctx) => {
      const seq = ctx.params.sequence || "lowercaseLetters";
      const localLocale = ctx.settings.customLocale || undefined;
      let items: readonly string[];
      if (seq === "monthsLongEn") items = getMonthNames("en-US", "long");
      else if (seq === "monthsShortEn") items = getMonthNames("en-US", "short");
      else if (seq === "monthsLongLocal") items = getMonthNames(localLocale, "long");
      else if (seq === "monthsShortLocal") items = getMonthNames(localLocale, "short");
      else if (seq === "daysLongEn") items = getDayNames("en-US", "long");
      else if (seq === "daysShortEn") items = getDayNames("en-US", "short");
      else if (seq === "daysLongLocal") items = getDayNames(localLocale, "long");
      else if (seq === "daysShortLocal") items = getDayNames(localLocale, "short");
      else items = STANDARD_SEQUENCES[seq as keyof typeof STANDARD_SEQUENCES] ?? STANDARD_SEQUENCES.lowercaseLetters;
      const count = ctx.params.count ? parseCount(ctx.params.count, items.length) : items.length;
      return { output: repeatSequence(items, count) };
    },
  },

  // ── Paste (1) ──────────────────────────────────────────────────────────────
  {
    id: "textPowerTools.spreadPaste",
    title: "Spread paste from clipboard",
    category: "Paste",
    kind: "transform",
    keywords: ["spread", "paste", "clipboard", "lines"],
    parameters: [
      {
        name: "mode",
        label: "Mode",
        type: "select",
        defaultValue: "once",
        options: [
          { title: "Once", value: "once" },
          { title: "Repeat", value: "repeat" },
        ],
      },
      {
        name: "emptyLines",
        label: "Empty Lines",
        type: "select",
        defaultValue: "include",
        options: [
          { title: "Include empty lines", value: "include" },
          { title: "Skip empty lines", value: "skip" },
        ],
      },
    ],
    execute: (ctx) => ({
      output: spreadPaste(ctx.input, ctx.clipboard, {
        repeat: ctx.params.mode === "repeat",
        skipEmpty: ctx.params.emptyLines === "skip",
      }),
    }),
  },

  // ── TextSlot (2) ───────────────────────────────────────────────────────────
  {
    id: "textPowerTools.pasteTextSlot",
    title: "Paste text slot",
    category: "TextSlot",
    kind: "pasteSlot",
    keywords: ["slot", "paste", "snippet", "clipboard"],
    parameters: [
      {
        name: "slot",
        label: "Slot",
        type: "select",
        defaultValue: "1",
        options: [1, 2, 3, 4, 5].map((n) => ({ title: `Slot ${n}`, value: String(n) })),
      },
    ],
    execute: (ctx) => ({ output: ctx.params.slotContent ?? "" }),
  },
  {
    id: "textPowerTools.setTextSlot",
    title: "Set text slot",
    category: "TextSlot",
    kind: "setSlot",
    keywords: ["slot", "save", "store", "snippet"],
    parameters: [
      {
        name: "slot",
        label: "Slot",
        type: "select",
        defaultValue: "1",
        options: [1, 2, 3, 4, 5].map((n) => ({ title: `Slot ${n}`, value: String(n) })),
      },
      { name: "content", label: "Content (blank = selection)", type: "text", required: false },
    ],
    execute: (ctx) => ({
      output: ctx.params.content || ctx.input,
      message: `Saved to text slot ${ctx.params.slot || "1"}`,
    }),
  },

  // ── Converter (3) ──────────────────────────────────────────────────────────
  {
    id: "textPowerTools.convertHexToDecimal",
    title: "Convert hex to decimal",
    category: "Converter",
    kind: "transform",
    keywords: ["hex", "hexadecimal", "decimal", "convert"],
    parameters: [
      { name: "arithmetic", label: "Bit Width", type: "select", defaultValue: "arbitrary", options: ARITHMETIC_OPTIONS },
    ],
    execute: (ctx) =>
      convertNumbers(ctx.input, {
        source: "hexadecimal",
        target: "decimal",
        arithmetic: parseArithmetic(ctx.params.arithmetic),
        settings: ctx.settings,
      }),
  },
  {
    id: "textPowerTools.convertDecimalToHex",
    title: "Convert decimal to hex",
    category: "Converter",
    kind: "transform",
    keywords: ["decimal", "hex", "hexadecimal", "convert"],
    parameters: [
      { name: "arithmetic", label: "Bit Width", type: "select", defaultValue: "arbitrary", options: ARITHMETIC_OPTIONS },
    ],
    execute: (ctx) =>
      convertNumbers(ctx.input, {
        source: "decimal",
        target: "hexadecimal",
        arithmetic: parseArithmetic(ctx.params.arithmetic),
        settings: ctx.settings,
      }),
  },
  {
    id: "textPowerTools.commaizeNumbers",
    title: "Commaize / format numbers",
    category: "Converter",
    kind: "transform",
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
  },

  // ── IncreaseDecrease (2) ───────────────────────────────────────────────────
  {
    id: "textPowerTools.changeDecimalNumbers",
    title: "Change decimal numbers",
    category: "IncreaseDecrease",
    kind: "transform",
    keywords: ["increase", "decrease", "increment", "decrement", "decimal", "math"],
    parameters: [
      { name: "increment", label: "Increment (e.g. 1, -1, 10)", type: "text", defaultValue: "1", required: false },
    ],
    execute: (ctx) =>
      convertNumbers(ctx.input, {
        source: "decimal",
        target: "decimal",
        increment: parseBigIntParam(ctx.params.increment),
        settings: ctx.settings,
      }),
  },
  {
    id: "textPowerTools.changeHexNumbers",
    title: "Change hex numbers",
    category: "IncreaseDecrease",
    kind: "transform",
    keywords: ["increase", "decrease", "increment", "decrement", "hex", "math"],
    parameters: [
      { name: "increment", label: "Increment (decimal, e.g. 1, -1)", type: "text", defaultValue: "1", required: false },
      { name: "arithmetic", label: "Bit Width", type: "select", defaultValue: "arbitrary", options: ARITHMETIC_OPTIONS },
    ],
    execute: (ctx) =>
      convertNumbers(ctx.input, {
        source: "hexadecimal",
        target: "hexadecimal",
        arithmetic: parseArithmetic(ctx.params.arithmetic),
        increment: parseBigIntParam(ctx.params.increment),
        settings: ctx.settings,
      }),
  },

  // ── Encoder (8) ────────────────────────────────────────────────────────────
  {
    id: "textPowerTools.urlEncodeDecode",
    title: "URL encode / decode",
    category: "Encoder",
    kind: "transform",
    keywords: ["url", "uri", "percent", "encode", "decode"],
    parameters: [
      { name: "direction", label: "Direction", type: "select", defaultValue: "encode", options: DIRECTION_OPTIONS },
      { name: "scope", label: "Scope", type: "select", defaultValue: "whole", options: SCOPE_OPTIONS_WHOLE_DEFAULT },
    ],
    execute: (ctx) => ({
      output: modifyEncoding(
        ctx.input,
        "url",
        ctx.params.direction === "decode" ? "decode" : "encode",
        ctx.params.scope === "eachLine",
      ),
    }),
  },
  {
    id: "textPowerTools.htmlEntities",
    title: "HTML entities encode / decode",
    category: "Encoder",
    kind: "transform",
    keywords: ["html", "entities", "encode", "decode"],
    parameters: [
      { name: "direction", label: "Direction", type: "select", defaultValue: "encode", options: DIRECTION_OPTIONS },
      {
        name: "mode",
        label: "Mode",
        type: "select",
        defaultValue: "html",
        options: [
          { title: "Standard special chars", value: "html" },
          { title: "Including non-ASCII", value: "htmlNonAscii" },
          { title: "All named references", value: "htmlAllNamed" },
        ],
      },
      { name: "scope", label: "Scope", type: "select", defaultValue: "whole", options: SCOPE_OPTIONS_WHOLE_DEFAULT },
    ],
    execute: (ctx) => ({
      output: modifyEncoding(
        ctx.input,
        (ctx.params.mode as EncodingType) || "html",
        ctx.params.direction === "decode" ? "decode" : "encode",
        ctx.params.scope === "eachLine",
      ),
    }),
  },
  {
    id: "textPowerTools.xmlEntities",
    title: "XML entities encode / decode",
    category: "Encoder",
    kind: "transform",
    keywords: ["xml", "entities", "encode", "decode"],
    parameters: [
      { name: "direction", label: "Direction", type: "select", defaultValue: "encode", options: DIRECTION_OPTIONS },
      { name: "scope", label: "Scope", type: "select", defaultValue: "whole", options: SCOPE_OPTIONS_WHOLE_DEFAULT },
    ],
    execute: (ctx) => ({
      output: modifyEncoding(
        ctx.input,
        "xml",
        ctx.params.direction === "decode" ? "decode" : "encode",
        ctx.params.scope === "eachLine",
      ),
    }),
  },
  {
    id: "textPowerTools.jsonEscape",
    title: "JSON escape / unescape",
    category: "Encoder",
    kind: "transform",
    keywords: ["json", "escape", "unescape", "string"],
    parameters: [
      { name: "direction", label: "Direction", type: "select", defaultValue: "encode", options: DIRECTION_OPTIONS },
    ],
    execute: (ctx) => ({
      output: modifyEncoding(ctx.input, "json", ctx.params.direction === "decode" ? "decode" : "encode", false),
    }),
  },
  {
    id: "textPowerTools.convertToJsonString",
    title: "Convert lines to JSON strings",
    category: "Encoder",
    kind: "transform",
    keywords: ["json", "string", "literal", "quote"],
    execute: (ctx) => ({ output: transformTextLines(ctx.input, "jsonString") }),
  },
  {
    id: "textPowerTools.unicodeEscapes",
    title: "Unicode escapes encode / decode",
    category: "Encoder",
    kind: "transform",
    keywords: ["unicode", "escape", "encode", "decode"],
    parameters: [
      { name: "direction", label: "Direction", type: "select", defaultValue: "encode", options: DIRECTION_OPTIONS },
      { name: "scope", label: "Scope", type: "select", defaultValue: "eachLine", options: SCOPE_OPTIONS_LINE_DEFAULT },
    ],
    execute: (ctx) => ({
      output: modifyEncoding(
        ctx.input,
        "unicodeEscape",
        ctx.params.direction === "decode" ? "decode" : "encode",
        ctx.params.scope !== "whole",
      ),
    }),
  },
  {
    id: "textPowerTools.base64",
    title: "Base64 encode / decode",
    category: "Encoder",
    kind: "transform",
    keywords: ["base64", "b64", "encode", "decode"],
    parameters: [
      { name: "direction", label: "Direction", type: "select", defaultValue: "encode", options: DIRECTION_OPTIONS },
      { name: "scope", label: "Scope", type: "select", defaultValue: "whole", options: SCOPE_OPTIONS_WHOLE_DEFAULT },
    ],
    execute: (ctx) => ({
      output: modifyEncoding(
        ctx.input,
        "base64",
        ctx.params.direction === "decode" ? "decode" : "encode",
        ctx.params.scope === "eachLine",
      ),
    }),
  },
];
