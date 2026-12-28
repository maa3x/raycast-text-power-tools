import { transformUnicodeEscapes } from "../../transforms/encode/unicode";
import { CommandDefinition } from "../../types";
import { DIRECTION_OPTIONS, SCOPE_OPTIONS_LINE_DEFAULT } from "./shared";

export const unicodeEscapesCommand: CommandDefinition = {
  id: "textPowerTools.unicodeEscapes",
  cliName: "cmd-unicode-escapes",
  title: "Unicode Escapes Encode / Decode",
  category: "EncodeDecode",
  kind: "transform",
  customView: "optionList",
  keywords: ["unicode", "escape", "encode", "decode"],
  parameters: [
    {
      name: "direction",
      label: "Direction",
      type: "select",
      defaultValue: "encode",
      requireInlineSelection: true,
      options: DIRECTION_OPTIONS,
    },
    { name: "scope", label: "Scope", type: "select", defaultValue: "eachLine", options: SCOPE_OPTIONS_LINE_DEFAULT },
  ],
  execute: (ctx) => ({
    output: transformUnicodeEscapes(
      ctx.input,
      ctx.params.direction === "decode" ? "decode" : "encode",
      ctx.params.scope !== "whole",
    ),
  }),
};
