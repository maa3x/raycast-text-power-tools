import { slugifyLines } from "../../transforms/case/textOps";
import { CommandDefinition } from "../../types";

export const slugifyCommand: CommandDefinition = {
  id: "textPowerTools.slugify",
  cliName: "cmd-slugify",
  title: "Slugify",
  category: "ChangeCase",
  kind: "transform",
  instant: true,
  parameters: [
    {
      name: "alphabet",
      label: "Alphabet",
      type: "select",
      defaultValue: "ascii",
      inline: false,
      options: [
        { title: "Latin ASCII", value: "ascii" },
        { title: "Unicode", value: "unicode" },
      ],
    },
    { name: "separator", label: "Separator", type: "text", defaultValue: "-", inline: false },
  ],
  keywords: ["slug", "url", "kebab"],
  execute: (ctx) => ({
    output: slugifyLines(ctx.input, ctx.params.alphabet === "unicode", ctx.params.separator || "-"),
  }),
};
