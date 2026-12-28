import { parseIntParam } from "../../params";
import { TruncatePosition, truncateLines } from "../../transforms/sanitize/truncate";
import { CommandDefinition } from "../../types";

export const truncateLinesCommand: CommandDefinition = {
  id: "textPowerTools.truncateLines",
  cliName: "cmd-truncate-lines",
  title: "Truncate Lines",
  category: "Sanitize",
  kind: "transform",
  keywords: ["truncate", "shorten", "ellipsis", "cut", "max", "length", "clip"],
  parameters: [
    {
      name: "maxLength",
      label: "Max Length",
      type: "number",
      placeholder: "80",
      required: true,
    },
    {
      name: "position",
      label: "Position",
      type: "select",
      defaultValue: "end",
      options: [
        { title: "End", value: "end" },
        { title: "Start", value: "start" },
        { title: "Middle", value: "middle" },
      ],
    },
    {
      name: "ellipsis",
      label: "Ellipsis",
      type: "text",
      defaultValue: "...",
      placeholder: "...",
      required: false,
    },
  ],
  execute: (ctx) => ({
    output: truncateLines(
      ctx.input,
      parseIntParam(ctx.params.maxLength, 0, "Max length"),
      (ctx.params.position as TruncatePosition) || "end",
      ctx.params.ellipsis ?? "...",
    ),
  }),
};
