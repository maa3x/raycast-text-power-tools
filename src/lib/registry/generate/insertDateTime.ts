import { insertFact } from "../../transforms/generate/dateTime";
import { CommandDefinition } from "../../types";

export const insertDateTimeCommand: CommandDefinition = {
  id: "textPowerTools.insertDateTime",
  cliName: "cmd-insert-date-time",
  title: "Insert Date / Time",
  category: "Generate",
  kind: "generate",
  customView: "optionList",
  keywords: ["date", "time", "timestamp", "utc", "unix", "iso"],
  parameters: [
    {
      name: "kind",
      label: "Format",
      type: "select",
      defaultValue: "utcTimestamp",
      requireInlineSelection: true,
      options: [
        { title: "UTC ISO timestamp", value: "utcTimestamp" },
        { title: "Unix timestamp (seconds)", value: "unixTimestamp" },
        { title: "Date (en-US)", value: "date" },
        { title: "Local date", value: "localDate" },
        { title: "Time (en-US)", value: "time" },
        { title: "Local time", value: "localTime" },
        { title: "Timestamp (en-US)", value: "timestamp" },
        { title: "Local timestamp", value: "localTimestamp" },
      ],
    },
  ],
  execute: (ctx) => ({
    output: insertFact(
      (ctx.params.kind as
        | "date"
        | "localDate"
        | "time"
        | "localTime"
        | "timestamp"
        | "localTimestamp"
        | "utcTimestamp"
        | "unixTimestamp") || "utcTimestamp",
      ctx.settings,
    ),
  }),
};
