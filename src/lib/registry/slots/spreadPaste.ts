import { SpreadPastePlacement, spreadPasteWithWarning } from "../../transforms/spreadPaste";
import { CommandDefinition } from "../../types";

export const spreadPasteCommand: CommandDefinition = {
  id: "textPowerTools.spreadPaste",
  cliName: "cmd-spread-paste",
  title: "Spread Paste from Clipboard",
  category: "TextSlots",
  kind: "transform",
  lineBased: true,
  customView: "optionList",
  keywords: ["spread", "paste", "clipboard", "lines", "prefix", "suffix"],
  parameters: [
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "once",
      options: [
        { title: "Once", value: "once" },
        { title: "Repeat", value: "repeat" },
      ],
    },
    {
      name: "emptyLines",
      label: "Empty Lines",
      type: "select",
      defaultValue: "include",
      options: [
        { title: "Include empty lines", value: "include" },
        { title: "Skip empty lines", value: "skip" },
      ],
    },
    {
      name: "placement",
      label: "Placement",
      type: "select",
      defaultValue: "replace",
      inline: false,
      options: [
        { title: "Replace line", value: "replace" },
        { title: "Prefix line", value: "prefix" },
        { title: "Suffix line", value: "suffix" },
      ],
    },
    {
      name: "placementSeparator",
      label: "Placement Separator",
      type: "text",
      defaultValue: "",
      required: false,
      inline: false,
    },
  ],
  execute: (ctx) => {
    const placement: SpreadPastePlacement =
      ctx.params.placement === "prefix" || ctx.params.placement === "suffix" ? ctx.params.placement : "replace";
    const res = spreadPasteWithWarning(ctx.input, ctx.clipboard, {
      repeat: ctx.params.mode === "repeat",
      skipEmpty: ctx.params.emptyLines === "skip",
      placement,
      placementSeparator: ctx.params.placementSeparator ?? "",
    });
    return {
      output: res.output,
      warning: res.warning,
    };
  },
};
