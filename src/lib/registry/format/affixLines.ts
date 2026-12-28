import { affixLines } from "../../transforms/format/affix";
import { CommandDefinition } from "../../types";

export const affixLinesCommand: CommandDefinition = {
  id: "textPowerTools.affixLines",
  cliName: "cmd-affix-lines",
  title: "Affix / Wrap Lines",
  category: "Format",
  kind: "transform",
  keywords: ["prefix", "suffix", "prepend", "append", "wrap", "quote", "affix"],
  parameters: [
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "prefix",
      requireInlineSelection: true,
      options: [
        { title: "Prefix only", value: "prefix" },
        { title: "Suffix only", value: "suffix" },
        { title: "Wrap (same text)", value: "both" },
        { title: "Wrap (prefix & suffix)", value: "wrap" },
      ],
    },
    { name: "prefix", label: "Text / Prefix", type: "text", required: true, placeholder: "Prefix or wrapper" },
    { name: "suffix", label: "Suffix (for Wrap mode)", type: "text", required: false, placeholder: "Closing text" },
  ],
  execute: (ctx) => {
    const mode = ctx.params.mode || "prefix";
    const text = ctx.params.prefix ?? "";
    const suffix = ctx.params.suffix ?? "";
    if (mode === "suffix") {
      return { output: affixLines(ctx.input, "", text) };
    }
    if (mode === "both") {
      return { output: affixLines(ctx.input, text, text) };
    }
    if (mode === "wrap") {
      return { output: affixLines(ctx.input, text, suffix) };
    }
    return { output: affixLines(ctx.input, text, "") };
  },
};
