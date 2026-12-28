import { parseCount } from "../../params";
import { FakeDateTimeField, generateFakeDateTime } from "../../transforms/faker/dateTime";
import { CommandDefinition } from "../../types";

export const generateFakeDateTimeCommand: CommandDefinition = {
  id: "textPowerTools.generateFakeDateTime",
  cliName: "cmd-generate-fake-date-time",
  title: "Generate Fake Date / Time",
  category: "Generate",
  kind: "generate",
  customView: "optionList",
  keywords: ["faker", "fake", "date", "time", "timezone", "weekday", "month", "calendar"],
  parameters: [
    {
      name: "field",
      label: "Field",
      type: "select",
      defaultValue: "date",
      requireInlineSelection: true,
      options: [
        { title: "Date (YYYY-MM-DD)", value: "date" },
        { title: "Time (12-hour)", value: "time12" },
        { title: "Time (24-hour)", value: "time24" },
        { title: "Timezone", value: "timezone" },
        { title: "Weekday (short)", value: "weekdayShort" },
        { title: "Weekday (long)", value: "weekdayLong" },
        { title: "Month (short)", value: "monthShort" },
        { title: "Month (long)", value: "monthLong" },
        { title: "Calendar (ASCII month)", value: "calendar" },
      ],
    },
    { name: "count", label: "Count", type: "number", defaultValue: "5", required: false },
  ],
  execute: (ctx) => ({
    output: generateFakeDateTime((ctx.params.field as FakeDateTimeField) || "date", parseCount(ctx.params.count, 5)),
  }),
};
