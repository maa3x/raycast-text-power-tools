import { commaizeNumbers } from "../../transforms/numbers";
import { CommandDefinition } from "../../types";

export const commaizeNumbersCommand: CommandDefinition = {
  id: "textPowerTools.commaizeNumbers",
  cliName: "cmd-commaize-numbers",
  title: "Commaize / Format Numbers",
  category: "Format",
  kind: "transform",
  customView: "optionList",
  keywords: ["comma", "commaize", "thousands", "separator", "format", "number", "numeric"],
  parameters: [
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "add",
      options: [
        { title: "Add separators", value: "add" },
        { title: "Remove separators", value: "remove" },
      ],
    },
    {
      name: "separator",
      label: "Separator",
      type: "select",
      defaultValue: ",",
      options: [
        { title: "Comma (,)", value: "," },
        { title: "Underscore (_)", value: "_" },
        { title: "Space ( )", value: " " },
      ],
    },
  ],
  execute: (ctx) => ({
    output: commaizeNumbers(
      ctx.input,
      ctx.params.mode === "remove" ? "remove" : "add",
      ctx.params.separator === "_" || ctx.params.separator === " " ? ctx.params.separator : ",",
    ),
  }),
};
