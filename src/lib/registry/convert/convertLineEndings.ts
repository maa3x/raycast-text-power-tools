import { LineEndingTarget, convertLineEndings } from "../../transforms/convert/lineEndings";
import { CommandDefinition } from "../../types";

function parseLineEndingTarget(raw: string | undefined): LineEndingTarget {
  if (raw === "crlf" || raw === "cr") {
    return raw;
  }
  return "lf";
}

export const convertLineEndingsCommand: CommandDefinition = {
  id: "textPowerTools.convertLineEndings",
  cliName: "cmd-convert-line-endings",
  title: "Convert Line Endings",
  category: "Convert",
  kind: "transform",
  customView: "optionList",
  lineBased: false,
  keywords: ["line", "endings", "eol", "lf", "crlf", "cr", "windows", "unix", "mac"],
  parameters: [
    {
      name: "target",
      label: "Target Line Ending",
      type: "select",
      defaultValue: "lf",
      options: [
        { title: "LF (\\n — Unix/macOS)", value: "lf" },
        { title: "CRLF (\\r\\n — Windows)", value: "crlf" },
        { title: "CR (\\r — Classic Mac)", value: "cr" },
      ],
    },
  ],
  execute: (ctx) => convertLineEndings(ctx.input, parseLineEndingTarget(ctx.params.target)),
};
