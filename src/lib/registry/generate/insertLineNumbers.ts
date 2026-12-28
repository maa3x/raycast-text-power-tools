import { parseIntParam } from "../../params";
import { insertLineNumbers } from "../../transforms/generate/lineNumbers";
import { CommandDefinition } from "../../types";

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
