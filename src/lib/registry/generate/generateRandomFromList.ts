import { parseCount } from "../../params";
import { generateRandomFromList } from "../../transforms/generate/randomFromList";
import { CommandDefinition } from "../../types";

export const generateRandomFromListCommand: CommandDefinition = {
  id: "textPowerTools.generateRandomFromList",
  cliName: "cmd-generate-random-from-list",
  title: "Generate Random from List",
  category: "Generate",
  kind: "generate",
  keywords: ["random", "choice", "pick", "list"],
  parameters: [
    {
      name: "items",
      label: "Comma-separated Items",
      type: "text",
      placeholder: "foo, bar, baz",
      required: true,
      historyKey: "history.generateItems-fromRandomUserInput",
    },
    { name: "count", label: "Count", type: "number", defaultValue: "5", required: false },
  ],
  execute: (ctx) => ({
    output: generateRandomFromList(ctx.params.items ?? "", parseCount(ctx.params.count)),
  }),
};
