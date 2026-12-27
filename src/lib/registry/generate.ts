import {
  MAX_RANDOM_STRING_LENGTH,
  parseCount,
  parseIntParam,
  parseStrictDecimalBigInt,
  parseStrictFiniteNumber,
  parseStrictHexBigInt,
} from "../params";
import { CommandDefinition } from "../types";
import {
  CHAR_TABLES,
  IdType,
  STANDARD_SEQUENCES,
  generateIds,
  generateRandomCharWords,
  generateRandomFromList,
  getDayNames,
  getHexCharTable,
  getMonthNames,
  insertFact,
  insertLineNumbers,
  repeatSequence,
} from "../transforms/generateCore";
import {
  generateNumberSequence,
  generateRandomIntegerFromRange,
  generateRandomRealFromRange,
} from "../transforms/generateNumbers";
import { NumeralSystem } from "../transforms/numbers";

export const insertLineNumbersCommand: CommandDefinition = {
  id: "textPowerTools.insertLineNumbers",
  cliName: "cmd-insert-line-numbers",
  title: "Insert Line Numbers",
  category: "Generate",
  kind: "transform",
  lineBased: true,
  keywords: ["line", "numbers", "pad", "prefix", "start", "step"],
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
    { name: "start", label: "Start", type: "number", defaultValue: "1", required: false },
    { name: "step", label: "Step", type: "number", defaultValue: "1", required: false },
  ],
  execute: (ctx) => ({
    output: insertLineNumbers(
      ctx.input,
      ctx.params.style === "padded",
      parseIntParam(ctx.params.start, 1, "Start"),
      parseIntParam(ctx.params.step, 1, "Step"),
    ),
  }),
};

export const insertNumberSequenceCommand: CommandDefinition = {
  id: "textPowerTools.insertNumberSequence",
  cliName: "cmd-insert-number-sequence",
  title: "Insert Number Sequence",
  category: "Generate",
  kind: "generate",
  keywords: ["numbers", "sequence", "decimal", "hex", "hexadecimal", "roman", "counter"],
  parameters: [
    {
      name: "base",
      label: "Base",
      type: "select",
      defaultValue: "decimal",
      requireInlineSelection: true,
      options: [
        { title: "Decimal", value: "decimal" },
        { title: "Hexadecimal", value: "hex" },
        { title: "Roman numerals", value: "roman" },
      ],
    },
    { name: "start", label: "Start", type: "number", defaultValue: "1", required: false },
    { name: "count", label: "Count", type: "number", defaultValue: "10", required: false },
    { name: "step", label: "Step", type: "number", defaultValue: "1", required: false, inline: false },
  ],
  execute: (ctx) => {
    const base = ctx.params.base || "decimal";
    const numeralSystem: NumeralSystem = base === "hex" ? "hexadecimal" : base === "roman" ? "roman" : "decimal";
    const parse = numeralSystem === "hexadecimal" ? parseStrictHexBigInt : parseStrictDecimalBigInt;
    const start = parse(ctx.params.start, "1", "Start");
    const step = parse(ctx.params.step, "1", "Step");
    if (step === 0n) {
      throw new Error("Increment must be a non-zero number.");
    }
    return {
      output: generateNumberSequence(numeralSystem, start, step, parseCount(ctx.params.count, 10), ctx.settings),
    };
  },
};

export const insertSequenceCommand: CommandDefinition = {
  id: "textPowerTools.insertSequence",
  cliName: "cmd-insert-sequence",
  title: "Insert Predefined Sequence",
  category: "Generate",
  kind: "generate",
  customView: "optionList",
  keywords: ["sequence", "letters", "greek", "nato", "months", "days"],
  parameters: [
    {
      name: "sequence",
      label: "Sequence",
      type: "select",
      defaultValue: "lowercaseLetters",
      requireInlineSelection: true,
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
    const count = parseCount(ctx.params.count, items.length);
    return { output: repeatSequence(items, count) };
  },
};

export const insertDateTimeCommand: CommandDefinition = {
  id: "textPowerTools.insertDateTime",
  cliName: "cmd-insert-date-time",
  title: "Insert Date / Time",
  category: "Generate",
  kind: "generate",
  customView: "optionList",
  keywords: ["date", "time", "timestamp", "utc", "unix", "iso"],
  parameters: [
    {
      name: "kind",
      label: "Format",
      type: "select",
      defaultValue: "utcTimestamp",
      requireInlineSelection: true,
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
};

export const generateIdsCommand: CommandDefinition = {
  id: "textPowerTools.generateIds",
  cliName: "cmd-generate-ids",
  title: "Generate IDs",
  category: "Generate",
  kind: "generate",
  customView: "optionList",
  keywords: ["uuid", "guid", "v4", "v7", "ulid", "cuid2", "nanoid", "id"],
  parameters: [
    {
      name: "type",
      label: "ID Type",
      type: "select",
      defaultValue: "uuidV4",
      requireInlineSelection: true,
      options: [
        { title: "UUID v4", value: "uuidV4" },
        { title: "UUID v4 (no dashes)", value: "uuidV4NoDash" },
        { title: "UUID v7", value: "uuidV7" },
        { title: "ULID", value: "ulid" },
        { title: "CUID2", value: "cuid2" },
        { title: "NanoID", value: "nanoid" },
      ],
    },
    { name: "count", label: "Count", type: "number", defaultValue: "5", required: false },
  ],
  execute: (ctx) => ({
    output: generateIds((ctx.params.type as IdType) || "uuidV4", parseCount(ctx.params.count, 5)),
  }),
};

export const generateRandomNumberCommand: CommandDefinition = {
  id: "textPowerTools.generateRandomNumber",
  cliName: "cmd-generate-random-number",
  title: "Generate Random Number",
  category: "Generate",
  kind: "generate",
  keywords: ["random", "number", "int", "integer", "float", "real", "hex", "range"],
  parameters: [
    {
      name: "type",
      label: "Type",
      type: "select",
      defaultValue: "int",
      requireInlineSelection: true,
      options: [
        { title: "Integer", value: "int" },
        { title: "Float", value: "float" },
        { title: "Hexadecimal", value: "hex" },
      ],
    },
    { name: "min", label: "Min", type: "text", defaultValue: "1", required: false },
    { name: "max", label: "Max", type: "text", defaultValue: "100", required: false },
    { name: "count", label: "Count", type: "number", defaultValue: "5", required: false, inline: false },
  ],
  execute: (ctx) => {
    const type = ctx.params.type || "int";
    const count = parseCount(ctx.params.count, 5);
    if (type === "hex") {
      return {
        output: generateRandomIntegerFromRange(
          "hexadecimal",
          parseStrictHexBigInt(ctx.params.min, "1", "Min"),
          parseStrictHexBigInt(ctx.params.max, "ff", "Max"),
          count,
          ctx.settings,
        ),
      };
    }
    if (type === "float") {
      return {
        output: generateRandomRealFromRange(
          parseStrictFiniteNumber(ctx.params.min, 0, "Min"),
          parseStrictFiniteNumber(ctx.params.max, 1, "Max"),
          count,
        ),
      };
    }
    return {
      output: generateRandomIntegerFromRange(
        "decimal",
        parseStrictDecimalBigInt(ctx.params.min, "1", "Min"),
        parseStrictDecimalBigInt(ctx.params.max, "100", "Max"),
        count,
        ctx.settings,
      ),
    };
  },
};

export const generateRandomStringCommand: CommandDefinition = {
  id: "textPowerTools.generateRandomString",
  cliName: "cmd-generate-random-string",
  title: "Generate Random String",
  category: "Generate",
  kind: "generate",
  customView: "optionList",
  keywords: ["random", "word", "string", "password", "token", "hex", "ascii"],
  parameters: [
    {
      name: "charset",
      label: "Character Set",
      type: "select",
      defaultValue: "alphanumeric",
      requireInlineSelection: true,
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
    { name: "minLength", label: "Min Length", type: "number", defaultValue: "16", required: false },
    { name: "count", label: "Count", type: "number", defaultValue: "5", required: false },
    {
      name: "maxLength",
      label: "Max Length (optional)",
      type: "number",
      defaultValue: "",
      required: false,
      inline: false,
    },
  ],
  execute: (ctx) => {
    const minLength = parseIntParam(ctx.params.minLength, 16, "Min length");
    const rawMax = ctx.params.maxLength?.trim() ?? "";
    const maxLength = rawMax === "" ? minLength : parseIntParam(rawMax, minLength, "Max length");
    if (minLength < 1 || maxLength < 1) {
      throw new Error("Minimum and maximum length must be positive integers.");
    }
    if (maxLength < minLength) {
      throw new Error("Maximum length cannot be lower than minimum length.");
    }
    if (maxLength > MAX_RANDOM_STRING_LENGTH) {
      throw new Error(`Length cannot exceed ${MAX_RANDOM_STRING_LENGTH}.`);
    }
    const charset = ctx.params.charset || "alphanumeric";
    const table =
      charset === "hex"
        ? getHexCharTable(ctx.settings)
        : (CHAR_TABLES[charset as keyof typeof CHAR_TABLES] ?? CHAR_TABLES.alphanumeric);
    return { output: generateRandomCharWords(table, minLength, maxLength, parseCount(ctx.params.count, 5)) };
  },
};

export const generateRandomFromListCommand: CommandDefinition = {
  id: "textPowerTools.generateRandomFromList",
  cliName: "cmd-generate-random-from-list",
  title: "Generate Random from List",
  category: "Generate",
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
};

export const GENERATE_COMMANDS: CommandDefinition[] = [
  insertLineNumbersCommand,
  insertNumberSequenceCommand,
  insertSequenceCommand,
  insertDateTimeCommand,
  generateIdsCommand,
  generateRandomNumberCommand,
  generateRandomStringCommand,
  generateRandomFromListCommand,
];
