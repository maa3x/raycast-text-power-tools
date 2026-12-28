import { spreadPaste } from "../../transforms/spreadPaste";
import { CommandDefinition } from "../../types";

export const spreadPasteCommand: CommandDefinition = {
  id: "textPowerTools.spreadPaste",
  cliName: "cmd-spread-paste",
  title: "Spread Paste from Clipboard",
  category: "TextSlots",
  kind: "transform",
  lineBased: true,
  customView: "optionList",
  keywords: ["spread", "paste", "clipboard", "lines"],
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
  ],
  execute: (ctx) => ({
    output: spreadPaste(ctx.input, ctx.clipboard, {
      repeat: ctx.params.mode === "repeat",
      skipEmpty: ctx.params.emptyLines === "skip",
    }),
  }),
};
