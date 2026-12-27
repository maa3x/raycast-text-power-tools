import { JoinLinesMode, SplitLinesMode, joinLinesTransform, splitLines } from "../transforms/joinSplit";
import { CommandDefinition } from "../types";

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
  ],
  execute: (ctx) => ({
    output: splitLines(ctx.input, (ctx.params.mode || "bySeparator") as SplitLinesMode, ctx.params.value ?? ","),
  }),
};

export const joinLinesCommand: CommandDefinition = {
  id: "textPowerTools.joinLines",
  cliName: "cmd-join-lines",
  title: "Join Lines",
  category: "JoinSplit",
  kind: "transform",
  keywords: ["join", "merge", "combine", "lines", "reflow", "group", "single"],
  parameters: [
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "withSeparator",
      requireInlineSelection: true,
      options: [
        { title: "All lines with separator", value: "withSeparator" },
        { title: "Every N lines", value: "everyNthLine" },
        { title: "Until minimum length", value: "forMinLength" },
      ],
    },
    {
      name: "separator",
      label: "Separator",
      type: "text",
      defaultValue: " ",
      placeholder: "Space, comma, pipe...",
      required: false,
    },
    {
      name: "countOrLength",
      label: "N Lines / Min Length",
      type: "number",
      defaultValue: "",
      placeholder: "e.g. 2 or 80",
      required: false,
    },
  ],
  execute: (ctx) => ({
    output: joinLinesTransform(
      ctx.input,
      (ctx.params.mode || "withSeparator") as JoinLinesMode,
      ctx.params.separator ?? " ",
      ctx.params.countOrLength,
    ),
  }),
};

export const JOIN_SPLIT_COMMANDS: CommandDefinition[] = [splitLinesCommand, joinLinesCommand];
