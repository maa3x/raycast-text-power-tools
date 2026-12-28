import { transformUrlEncoding } from "../../transforms/encode/url";
import { CommandDefinition } from "../../types";
import { DIRECTION_OPTIONS, SCOPE_OPTIONS_WHOLE_DEFAULT } from "./shared";

export const urlEncodeDecodeCommand: CommandDefinition = {
  id: "textPowerTools.urlEncodeDecode",
  cliName: "cmd-url-encode-decode",
  title: "URL Encode / Decode",
  category: "EncodeDecode",
  kind: "transform",
  customView: "optionList",
  keywords: ["url", "uri", "percent", "form", "urlencoded", "x-www-form-urlencoded", "encode", "decode"],
  parameters: [
    {
      name: "direction",
      label: "Direction",
      type: "select",
      defaultValue: "encode",
      requireInlineSelection: true,
      options: DIRECTION_OPTIONS,
    },
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "url",
      options: [
        { title: "Component (encodeURIComponent)", value: "url" },
        { title: "Full URI (encodeURI)", value: "urlFull" },
        { title: "Path & Query (preserve structure)", value: "urlPathAndQuery" },
        { title: "Form (x-www-form-urlencoded)", value: "formUrlEncoded" },
      ],
    },
    { name: "scope", label: "Scope", type: "select", defaultValue: "whole", options: SCOPE_OPTIONS_WHOLE_DEFAULT },
  ],
  execute: (ctx) => {
    const mode =
      ctx.params.mode === "urlFull" || ctx.params.mode === "urlPathAndQuery" || ctx.params.mode === "formUrlEncoded"
        ? ctx.params.mode
        : "url";
    return {
      output: transformUrlEncoding(
        ctx.input,
        mode,
        ctx.params.direction === "decode" ? "decode" : "encode",
        ctx.params.scope === "eachLine",
      ),
    };
  },
};
