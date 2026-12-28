import { extractInformation } from "../../transforms/extract";
import { CommandDefinition } from "../../types";

export const extractInformationCommand: CommandDefinition = {
  id: "textPowerTools.extractInformation",
  cliName: "cmd-extract-information",
  title: "Extract Info (Regex)",
  category: "Extract",
  kind: "transform",
  keywords: ["regex", "extract", "capture", "replace"],
  parameters: [
    {
      name: "filter",
      label: "Filter Regex",
      type: "text",
      placeholder: "e.g. id=(\\d+)",
      required: true,
      historyKey: "history.extractInfo-filter",
    },
    {
      name: "replacement",
      label: "Replacement Rule",
      type: "text",
      placeholder: "e.g. $1",
      required: true,
      historyKey: "history.extractInfo-replacement",
    },
  ],
  execute: (ctx) => extractInformation(ctx.input, ctx.params.filter ?? "", ctx.params.replacement ?? "", ctx.settings),
};
