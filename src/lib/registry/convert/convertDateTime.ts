import { DateTimeTarget, convertDateTime } from "../../transforms/convert/dateTime";
import { CommandDefinition } from "../../types";

function parseDateTimeTarget(raw: string | undefined): DateTimeTarget {
  if (raw === "datetime" || raw === "unixSeconds" || raw === "unixMs" || raw === "utc" || raw === "local") {
    return raw;
  }
  return "iso";
}

export const convertDateTimeCommand: CommandDefinition = {
  id: "textPowerTools.convertDateTime",
  cliName: "cmd-convert-date-time",
  title: "Convert Date / Timestamp",
  category: "Convert",
  kind: "transform",
  customView: "optionList",
  keywords: ["date", "time", "datetime", "timestamp", "unix", "epoch", "iso", "utc", "local", "convert"],
  parameters: [
    {
      name: "target",
      label: "Target Format",
      type: "select",
      defaultValue: "iso",
      options: [
        { title: "ISO 8601 (UTC)", value: "iso" },
        { title: "DateTime (YYYY-MM-DD HH:mm:ss UTC)", value: "datetime" },
        { title: "Unix Timestamp (seconds)", value: "unixSeconds" },
        { title: "Unix Timestamp (ms)", value: "unixMs" },
        { title: "UTC String", value: "utc" },
        { title: "Local Date/Time", value: "local" },
      ],
    },
  ],
  execute: (ctx) => convertDateTime(ctx.input, parseDateTimeTarget(ctx.params.target), ctx.settings),
};
