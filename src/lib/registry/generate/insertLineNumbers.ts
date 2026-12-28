import { parseIntParam } from "../../params";
import { LineNumberScope, insertLineNumbers } from "../../transforms/generate/lineNumbers";
import { CommandDefinition } from "../../types";

export const insertLineNumbersCommand: CommandDefinition = {
  id: "textPowerTools.insertLineNumbers",
  cliName: "cmd-insert-line-numbers",
  title: "Insert Line Numbers",
  category: "Generate",
  kind: "transform",
  lineBased: true,
  keywords: ["line", "numbers", "pad", "prefix", "start", "step", "paragraph", "skip", "empty"],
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
    {
      name: "scope",
      label: "Scope",
      type: "select",
      defaultValue: "all",
      inline: false,
      options: [
        { title: "All lines", value: "all" },
        { title: "Per paragraph", value: "perParagraph" },
      ],
    },
    {
      name: "skipEmpty",
      label: "Skip Empty Lines",
      type: "select",
      defaultValue: "no",
      inline: false,
      options: [
        { title: "No", value: "no" },
        { title: "Yes", value: "yes" },
      ],
    },
  ],
  execute: (ctx) => ({
    output: insertLineNumbers(
      ctx.input,
      ctx.params.style === "padded",
      parseIntParam(ctx.params.start, 1, "Start"),
      parseIntParam(ctx.params.step, 1, "Step"),
      {
        scope: ctx.params.scope === "perParagraph" ? ("perParagraph" as LineNumberScope) : "all",
        skipEmpty: ctx.params.skipEmpty === "yes",
      },
    ),
  }),
};
