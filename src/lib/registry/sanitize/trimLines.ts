import { trimLines } from "../../transforms/sanitize/trim";
import { CommandDefinition } from "../../types";

export const trimLinesCommand: CommandDefinition = {
  id: "textPowerTools.trimLines",
  cliName: "cmd-trim-lines",
  title: "Trim Lines",
  category: "Sanitize",
  kind: "transform",
  customView: "optionList",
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
    {
      name: "chars",
      label: "Characters to Trim",
      type: "text",
      placeholder: "Leave empty for whitespace (e.g. -,)",
      required: false,
      inline: false,
    },
  ],
  execute: (ctx) => ({
    output: trimLines(ctx.input, (ctx.params.direction as "start" | "end" | "both") || "both", ctx.params.chars),
  }),
};
