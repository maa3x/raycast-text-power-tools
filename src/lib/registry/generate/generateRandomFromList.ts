import { parseCount } from "../../params";
import { ListDelimiter, generateRandomFromList } from "../../transforms/generate/randomFromList";
import { CommandDefinition } from "../../types";

export const generateRandomFromListCommand: CommandDefinition = {
  id: "textPowerTools.generateRandomFromList",
  cliName: "cmd-generate-random-from-list",
  title: "Generate Random from List",
  category: "Generate",
  kind: "generate",
  keywords: ["random", "choice", "pick", "list", "line", "comma"],
  parameters: [
    {
      name: "items",
      label: "Items",
      type: "text",
      multiline: true,
      placeholder: "foo, bar, baz",
      required: true,
      historyKey: "history.generateItems-fromRandomUserInput",
    },
    { name: "count", label: "Count", type: "number", defaultValue: "5", required: false },
    {
      name: "delimiter",
      label: "Delimiter",
      type: "select",
      defaultValue: "comma",
      inline: false,
      options: [
        { title: "Comma-separated", value: "comma" },
        { title: "One item per line", value: "line" },
      ],
    },
  ],
  execute: (ctx) => ({
    output: generateRandomFromList(
      ctx.params.items ?? "",
      parseCount(ctx.params.count),
      ctx.params.delimiter === "line" ? ("line" as ListDelimiter) : "comma",
    ),
  }),
};
