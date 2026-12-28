import { parseIntParam } from "../../params";
import { repeatText } from "../../transforms/case/textOps";
import { CommandDefinition } from "../../types";

export const repeatTextCommand: CommandDefinition = {
  id: "textPowerTools.repeatText",
  cliName: "cmd-repeat-text",
  lineBased: false,
  title: "Repeat Text",
  category: "ChangeCase",
  kind: "transform",
  keywords: ["duplicate", "repeat", "double", "multiply"],
  parameters: [
    { name: "repeatCount", label: "Repeat Count (≥ 2)", type: "number", defaultValue: "2", required: false },
    { name: "separator", label: "Between Copies", type: "text", inline: false },
  ],
  execute: (ctx) => ({
    output: repeatText(ctx.input, parseIntParam(ctx.params.repeatCount, 2, "Repeat count"), ctx.params.separator),
  }),
};
