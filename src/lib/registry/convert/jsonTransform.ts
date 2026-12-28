import { JsonTransformMode, transformJsonTools } from "../../transforms/jsonTools";
import { CommandDefinition } from "../../types";

const JSON_TRANSFORM_MODES: readonly JsonTransformMode[] = [
  "flatten",
  "unflatten",
  "jsonToCsv",
  "csvToJson",
  "jsonToTypeScript",
];

function parseJsonTransformMode(raw: string | undefined): JsonTransformMode {
  if (raw && (JSON_TRANSFORM_MODES as readonly string[]).includes(raw)) {
    return raw as JsonTransformMode;
  }
  return "flatten";
}

export const jsonTransformCommand: CommandDefinition = {
  id: "textPowerTools.jsonTransform",
  cliName: "cmd-json-transform",
  title: "JSON Power Tools",
  category: "Convert",
  kind: "transform",
  lineBased: false,
  customView: "optionList",
  keywords: ["json", "flatten", "unflatten", "csv", "typescript", "interface", "schema", "convert", "table"],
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
      ],
    },
  ],
  execute: (ctx) => transformJsonTools(ctx.input, parseJsonTransformMode(ctx.params.mode)),
};
