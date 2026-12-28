import { parseCount, parseStrictDecimalBigInt, parseStrictFiniteNumber, parseStrictHexBigInt } from "../../params";
import { generateRandomIntegerFromRange, generateRandomRealFromRange } from "../../transforms/generate/randomNumbers";
import { CommandDefinition } from "../../types";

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
    {
      name: "unique",
      label: "Unique (integers/hex)",
      type: "select",
      defaultValue: "no",
      inline: false,
      options: [
        { title: "No (allow duplicates)", value: "no" },
        { title: "Yes (distinct values)", value: "yes" },
      ],
    },
  ],
  execute: (ctx) => {
    const type = ctx.params.type || "int";
    const count = parseCount(ctx.params.count, 5);
    const unique = ctx.params.unique === "yes";
    if (type === "hex") {
      return {
        output: generateRandomIntegerFromRange(
          "hexadecimal",
          parseStrictHexBigInt(ctx.params.min, "1", "Min"),
          parseStrictHexBigInt(ctx.params.max, "ff", "Max"),
          count,
          ctx.settings,
          { unique },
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
        { unique },
      ),
    };
  },
};
