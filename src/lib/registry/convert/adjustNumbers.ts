import { parseStrictDecimalBigInt } from "../../params";
import { AdjustBase, adjustNumbers } from "../../transforms/convert/adjustNumbers";
import { CommandDefinition } from "../../types";
import { ARITHMETIC_OPTIONS, parseArithmetic } from "./shared";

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
    {
      name: "occurrence",
      label: "Occurrence (all or 1, 2, ...)",
      type: "text",
      defaultValue: "all",
      placeholder: "all",
      required: false,
      inline: false,
    },
  ],
  execute: (ctx) => {
    const base: AdjustBase = ctx.params.base === "hex" ? "hex" : "decimal";
    const increment = parseStrictDecimalBigInt(ctx.params.increment, "1", "Increment");
    return adjustNumbers(ctx.input, {
      base,
      increment,
      arithmetic: parseArithmetic(ctx.params.arithmetic),
      occurrence: ctx.params.occurrence,
      settings: ctx.settings,
    });
  },
};
