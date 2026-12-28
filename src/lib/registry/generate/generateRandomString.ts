import { MAX_RANDOM_STRING_LENGTH, parseCount, parseIntParam } from "../../params";
import { CHAR_TABLES, generateRandomCharWords, getHexCharTable } from "../../transforms/generate/randomString";
import { CommandDefinition } from "../../types";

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
    { name: "exclude", type: "text", label: "Exclude Characters", placeholder: "0O1l", inline: false },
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
    const excluded = new Set(ctx.params.exclude ?? "");
    const allowed = Array.from(table)
      .filter((ch) => !excluded.has(ch))
      .join("");
    if (!allowed) throw new Error("Exclusions remove every available character.");
    return { output: generateRandomCharWords(allowed, minLength, maxLength, parseCount(ctx.params.count, 5)) };
  },
};
