import { JsonTransformMode, MissingBehavior, transformJsonTools } from "../../transforms/jsonTools";
import { CommandDefinition } from "../../types";

const JSON_TRANSFORM_MODES: readonly JsonTransformMode[] = [
  "flatten",
  "unflatten",
  "jsonToCsv",
  "csvToJson",
  "jsonToTypeScript",
  "extractPath",
];

function parseJsonTransformMode(raw: string | undefined): JsonTransformMode {
  if (raw && (JSON_TRANSFORM_MODES as readonly string[]).includes(raw)) {
    return raw as JsonTransformMode;
  }
  return "flatten";
}

function parseMissingBehavior(raw: string | undefined): MissingBehavior {
  return raw === "strict" ? "strict" : "skip";
}

export const jsonTransformCommand: CommandDefinition = {
  id: "textPowerTools.jsonTransform",
  cliName: "cmd-json-transform",
  title: "JSON Power Tools",
  category: "Convert",
  kind: "transform",
  lineBased: false,
  customView: "optionList",
  keywords: [
    "json",
    "path",
    "jsonpath",
    "extract",
    "flatten",
    "unflatten",
    "csv",
    "typescript",
    "interface",
    "schema",
    "convert",
    "table",
  ],
  parameters: [
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "flatten",
      options: [
        { title: "Flatten (Dot-Notation)", value: "flatten" },
        { title: "Unflatten (Nested JSON)", value: "unflatten" },
        { title: "JSON → CSV", value: "jsonToCsv" },
        { title: "CSV → JSON", value: "csvToJson" },
        { title: "JSON → TypeScript Interface", value: "jsonToTypeScript" },
        { title: "Extract by Path (JSON Path)", value: "extractPath" },
      ],
    },
    {
      name: "path",
      label: "JSON Path (for Extract by Path)",
      type: "text",
      placeholder: "e.g. users[*].id",
      required: false,
      inline: false,
    },
    {
      name: "missingBehavior",
      label: "Missing Values",
      type: "select",
      defaultValue: "skip",
      inline: false,
      options: [
        { title: "Skip missing (warn count)", value: "skip" },
        { title: "Strict (throw error)", value: "strict" },
      ],
    },
  ],
  execute: (ctx) =>
    transformJsonTools(ctx.input, parseJsonTransformMode(ctx.params.mode), {
      path: ctx.params.path,
      missingBehavior: parseMissingBehavior(ctx.params.missingBehavior),
    }),
};
