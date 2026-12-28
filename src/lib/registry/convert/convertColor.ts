import { ColorTarget, convertColor } from "../../transforms/convert/color";
import { CommandDefinition } from "../../types";

function parseColorTarget(raw: string | undefined): ColorTarget {
  if (
    raw === "hex8" ||
    raw === "hex3" ||
    raw === "hex4" ||
    raw === "rgb" ||
    raw === "rgba" ||
    raw === "hsl" ||
    raw === "hsla"
  ) {
    return raw;
  }
  return "hex6";
}

export const convertColorCommand: CommandDefinition = {
  id: "textPowerTools.convertColor",
  cliName: "cmd-convert-color",
  title: "Convert Color Format",
  category: "Convert",
  kind: "transform",
  customView: "optionList",
  keywords: ["color", "colour", "hex", "rgb", "rgba", "hsl", "hsla", "css", "convert"],
  parameters: [
    {
      name: "target",
      label: "Target Format",
      type: "select",
      defaultValue: "hex6",
      options: [
        { title: "HEX (#rrggbb)", value: "hex6" },
        { title: "HEX8 (#rrggbbaa)", value: "hex8" },
        { title: "HEX3 (#rgb)", value: "hex3" },
        { title: "HEX4 (#rgba)", value: "hex4" },
        { title: "RGB", value: "rgb" },
        { title: "RGBA", value: "rgba" },
        { title: "HSL", value: "hsl" },
        { title: "HSLA", value: "hsla" },
      ],
    },
  ],
  execute: (ctx) => convertColor(ctx.input, parseColorTarget(ctx.params.target), ctx.settings),
};
