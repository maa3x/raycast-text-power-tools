import { SplitLinesMode, splitLines } from "../../transforms/joinSplit/split";
import { CommandDefinition } from "../../types";

export const splitLinesCommand: CommandDefinition = {
  id: "textPowerTools.splitLines",
  cliName: "cmd-split-lines",
  title: "Split Lines",
  category: "JoinSplit",
  kind: "transform",
  keywords: ["split", "explode", "delimiter", "wrap", "max", "length", "group", "blank"],
  parameters: [
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "bySeparator",
      requireInlineSelection: true,
      options: [
        { title: "By separator", value: "bySeparator" },
        { title: "Every N lines (insert blank line)", value: "everyNthLine" },
        { title: "Wrap at max length (word boundary)", value: "atMaxLengthWord" },
        { title: "Wrap at max length (hard wrap)", value: "atMaxLengthHard" },
      ],
    },
    {
      name: "value",
      label: "Separator or Positive Integer",
      type: "text",
      defaultValue: ",",
      placeholder: ", ; | or max length / N",
      required: false,
    },
    {
      name: "respectQuotes",
      label: "Respect Quotes",
      type: "select",
      defaultValue: "no",
      inline: false,
      options: [
        { title: "No (plain split)", value: "no" },
        { title: "Yes (ignore separator inside quotes)", value: "yes" },
      ],
    },
  ],
  execute: (ctx) => ({
    output: splitLines(
      ctx.input,
      (ctx.params.mode || "bySeparator") as SplitLinesMode,
      ctx.params.value ?? ",",
      ctx.params.respectQuotes === "yes",
    ),
  }),
};
