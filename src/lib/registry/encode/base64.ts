import { transformBase64 } from "../../transforms/encode/base64";
import { CommandDefinition } from "../../types";
import { DIRECTION_OPTIONS, SCOPE_OPTIONS_WHOLE_DEFAULT } from "./shared";

export const base64Command: CommandDefinition = {
  id: "textPowerTools.base64",
  cliName: "cmd-base64",
  title: "Base64 Encode / Decode",
  category: "EncodeDecode",
  kind: "transform",
  customView: "optionList",
  keywords: ["base64", "base64url", "b64", "encode", "decode"],
  parameters: [
    {
      name: "direction",
      label: "Direction",
      type: "select",
      defaultValue: "encode",
      requireInlineSelection: true,
      options: DIRECTION_OPTIONS,
    },
    { name: "scope", label: "Scope", type: "select", defaultValue: "whole", options: SCOPE_OPTIONS_WHOLE_DEFAULT },
  ],
  execute: (ctx) => ({
    output: transformBase64(
      ctx.input,
      ctx.params.direction === "decode" ? "decode" : "encode",
      ctx.params.scope === "eachLine",
    ),
  }),
};
