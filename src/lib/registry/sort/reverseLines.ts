import { reverseLines } from "../../transforms/sort/basic";
import { CommandDefinition } from "../../types";

export const reverseLinesCommand: CommandDefinition = {
  id: "textPowerTools.reverseLines",
  cliName: "cmd-reverse-lines",
  title: "Reverse Lines",
  category: "Sort",
  kind: "transform",
  instant: true,
  parameters: [
    {
      name: "scope",
      label: "Reverse",
      type: "select",
      defaultValue: "all",
      inline: false,
      options: [
        { title: "All Lines", value: "all" },
        { title: "Within Each Paragraph", value: "paragraphs" },
      ],
    },
  ],
  keywords: ["reverse", "invert", "order"],
  execute: (ctx) => ({ output: reverseLines(ctx.input, ctx.params.scope === "paragraphs") }),
};
