import { parseIntParam } from "../../params";
import { HumanizeMode, humanizeText } from "../../transforms/humanize";
import { CommandDefinition } from "../../types";

const HUMANIZE_MODES: readonly HumanizeMode[] = [
  "auto",
  "bytesBinary",
  "bytesDecimal",
  "bytesCompare",
  "duration",
  "durationShort",
  "numberShort",
  "numberLong",
  "ordinal",
  "numberWords",
  "list",
  "cron",
];

function parseHumanizeMode(raw: string | undefined): HumanizeMode {
  if (raw && (HUMANIZE_MODES as readonly string[]).includes(raw)) {
    return raw as HumanizeMode;
  }
  return "auto";
}

export const humanizeCommand: CommandDefinition = {
  id: "textPowerTools.humanize",
  cliName: "cmd-humanize",
  title: "Humanize (Bytes, Time, Numbers)",
  category: "Convert",
  kind: "transform",
  customView: "optionList",
  keywords: [
    "humanize",
    "bytes",
    "size",
    "mib",
    "duration",
    "time",
    "ms",
    "ordinal",
    "words",
    "number",
    "readable",
    "cron",
  ],
  parameters: [
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "auto",
      options: [
        { title: "Auto-detect", value: "auto" },
        { title: "Byte Size (Binary: KiB / MiB / GiB)", value: "bytesBinary" },
        { title: "Byte Size (Decimal: KB / MB / GB)", value: "bytesDecimal" },
        { title: "Byte Size (Compare Binary & Decimal)", value: "bytesCompare" },
        { title: "Duration (Long: 2 days 4 hours)", value: "duration" },
        { title: "Duration (Compact: 2d 4h 25m)", value: "durationShort" },
        { title: "Compact Number (1.23M)", value: "numberShort" },
        { title: "Long Number (1.23 million)", value: "numberLong" },
        { title: "Ordinal (1st, 2nd, 3rd)", value: "ordinal" },
        { title: "Number to Words", value: "numberWords" },
        { title: "Humanize List (a, b, and c)", value: "list" },
        { title: "Cron Expression (*/15 9-17 * * 1-5)", value: "cron" },
      ],
    },
    { name: "decimals", label: "Decimal Places", type: "number", defaultValue: "2", required: false },
  ],
  execute: (ctx) =>
    humanizeText(
      ctx.input,
      parseHumanizeMode(ctx.params.mode),
      parseIntParam(ctx.params.decimals, 2, "Decimal Places"),
    ),
};
