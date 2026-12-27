import { CommandDefinition } from "../types";
import {
  EncodingType,
  HashAlgorithm,
  HashMode,
  JsonEscapeMode,
  JwtDirection,
  QuoteType,
  escapeQuotes,
  hashText,
  modifyEncoding,
  transformJsonEscape,
  transformJwt,
} from "../transforms/encode";
import { ParseUrlMode, parseAndTransformUrl } from "../transforms/parseUrl";

const DIRECTION_OPTIONS = [
  { title: "Encode", value: "encode" },
  { title: "Decode", value: "decode" },
];

const SCOPE_OPTIONS_WHOLE_DEFAULT = [
  { title: "Whole text", value: "whole" },
  { title: "Each line", value: "eachLine" },
];

const SCOPE_OPTIONS_LINE_DEFAULT = [
  { title: "Each line", value: "eachLine" },
  { title: "Whole text", value: "whole" },
];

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
    output: modifyEncoding(
      ctx.input,
      "base64",
      ctx.params.direction === "decode" ? "decode" : "encode",
      ctx.params.scope === "eachLine",
    ),
  }),
};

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
        { title: "Form (x-www-form-urlencoded)", value: "formUrlEncoded" },
      ],
    },
    { name: "scope", label: "Scope", type: "select", defaultValue: "whole", options: SCOPE_OPTIONS_WHOLE_DEFAULT },
  ],
  execute: (ctx) => {
    const mode = ctx.params.mode === "urlFull" || ctx.params.mode === "formUrlEncoded" ? ctx.params.mode : "url";
    return {
      output: modifyEncoding(
        ctx.input,
        mode,
        ctx.params.direction === "decode" ? "decode" : "encode",
        ctx.params.scope === "eachLine",
      ),
    };
  },
};

export const htmlXmlEntitiesCommand: CommandDefinition = {
  id: "textPowerTools.htmlXmlEntities",
  cliName: "cmd-html-xml-entities",
  title: "HTML / XML Entities Encode / Decode",
  category: "EncodeDecode",
  kind: "transform",
  customView: "optionList",
  keywords: ["html", "xml", "entities", "encode", "decode"],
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
      name: "format",
      label: "Format",
      type: "select",
      defaultValue: "html",
      options: [
        { title: "HTML (special chars)", value: "html" },
        { title: "HTML (including non-ASCII)", value: "htmlNonAscii" },
        { title: "HTML (all named references)", value: "htmlAllNamed" },
        { title: "XML", value: "xml" },
      ],
    },
    { name: "scope", label: "Scope", type: "select", defaultValue: "whole", options: SCOPE_OPTIONS_WHOLE_DEFAULT },
  ],
  execute: (ctx) => {
    const allowed: EncodingType[] = ["html", "htmlNonAscii", "htmlAllNamed", "xml"];
    const format: EncodingType = allowed.includes(ctx.params.format as EncodingType)
      ? (ctx.params.format as EncodingType)
      : "html";
    return {
      output: modifyEncoding(
        ctx.input,
        format,
        ctx.params.direction === "decode" ? "decode" : "encode",
        ctx.params.scope === "eachLine",
      ),
    };
  },
};

export const jwtCommand: CommandDefinition = {
  id: "textPowerTools.jwt",
  cliName: "cmd-jwt",
  lineBased: false,
  title: "JWT Encode / Decode",
  category: "EncodeDecode",
  kind: "transform",
  customView: "optionList",
  keywords: ["jwt", "token", "bearer", "hs256", "json web token", "encode", "decode"],
  parameters: [
    {
      name: "direction",
      label: "Direction",
      type: "select",
      defaultValue: "decode",
      requireInlineSelection: true,
      options: [
        { title: "Decode", value: "decode" },
        { title: "Encode (HS256)", value: "encodeHS256" },
        { title: "Encode (unsigned)", value: "encodeUnsigned" },
      ],
    },
    {
      name: "secret",
      label: "Secret",
      type: "text",
      placeholder: "Signing secret (required for HS256)",
    },
  ],
  execute: (ctx) => {
    const direction: JwtDirection =
      ctx.params.direction === "encodeHS256" || ctx.params.direction === "encodeUnsigned"
        ? ctx.params.direction
        : "decode";
    return {
      output: transformJwt(ctx.input, direction, ctx.params.secret),
    };
  },
};

export const jsonEscapeCommand: CommandDefinition = {
  id: "textPowerTools.jsonEscape",
  cliName: "cmd-json-escape",
  lineBased: false,
  title: "JSON Escape / Unescape / Lines to Strings",
  category: "EncodeDecode",
  kind: "transform",
  customView: "optionList",
  keywords: ["json", "escape", "unescape", "string", "literal", "quote"],
  parameters: [
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "escape",
      requireInlineSelection: true,
      options: [
        { title: "Escape", value: "escape" },
        { title: "Unescape", value: "unescape" },
        { title: "Lines to JSON strings", value: "linesToJsonStrings" },
      ],
    },
  ],
  execute: (ctx) => {
    const mode: JsonEscapeMode =
      ctx.params.mode === "unescape" || ctx.params.mode === "linesToJsonStrings" ? ctx.params.mode : "escape";
    return {
      output: transformJsonEscape(ctx.input, mode),
    };
  },
};

export const escapeQuotesCommand: CommandDefinition = {
  id: "textPowerTools.escapeQuotes",
  cliName: "cmd-escape-quotes",
  title: "Escape / Unescape Quotes",
  category: "EncodeDecode",
  kind: "transform",
  customView: "optionList",
  keywords: ["escape", "unescape", "quote", "quotes", "double", "single", "backtick", "backslash"],
  parameters: [
    {
      name: "direction",
      label: "Direction",
      type: "select",
      defaultValue: "escape",
      requireInlineSelection: true,
      options: [
        { title: "Escape", value: "escape" },
        { title: "Unescape", value: "unescape" },
      ],
    },
    {
      name: "quoteType",
      label: "Quote Type",
      type: "select",
      defaultValue: "all",
      options: [
        { title: "All quotes (\", ', `)", value: "all" },
        { title: 'Double quotes (")', value: "double" },
        { title: "Single quotes (')", value: "single" },
        { title: "Backticks (`)", value: "backtick" },
      ],
    },
  ],
  execute: (ctx) => {
    const direction = ctx.params.direction === "unescape" ? "unescape" : "escape";
    const quoteType: QuoteType =
      ctx.params.quoteType === "double" || ctx.params.quoteType === "single" || ctx.params.quoteType === "backtick"
        ? ctx.params.quoteType
        : "all";
    return {
      output: escapeQuotes(ctx.input, direction, quoteType),
    };
  },
};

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
    output: modifyEncoding(
      ctx.input,
      "unicodeEscape",
      ctx.params.direction === "decode" ? "decode" : "encode",
      ctx.params.scope !== "whole",
    ),
  }),
};

export const hashTextCommand: CommandDefinition = {
  id: "textPowerTools.hashText",
  cliName: "cmd-hash-text",
  lineBased: false,
  title: "Hash Text",
  category: "EncodeDecode",
  kind: "transform",
  customView: "optionList",
  keywords: ["hash", "digest", "checksum", "md5", "sha1", "sha224", "sha256", "sha384", "sha512", "random"],
  parameters: [
    {
      name: "algorithm",
      label: "Algorithm",
      type: "select",
      defaultValue: "sha256",
      requireInlineSelection: true,
      options: [
        { title: "MD5", value: "md5" },
        { title: "SHA-1", value: "sha1" },
        { title: "SHA-224", value: "sha224" },
        { title: "SHA-256", value: "sha256" },
        { title: "SHA-384", value: "sha384" },
        { title: "SHA-512", value: "sha512" },
      ],
    },
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "whole",
      options: [
        { title: "Whole text", value: "whole" },
        { title: "Each line", value: "eachLine" },
        { title: "Random hashes", value: "random" },
      ],
    },
    {
      name: "count",
      label: "Count",
      type: "number",
      defaultValue: "5",
      placeholder: "5",
    },
  ],
  execute: (ctx) => {
    const allowed: HashAlgorithm[] = ["md5", "sha1", "sha224", "sha256", "sha384", "sha512"];
    const algorithm: HashAlgorithm = allowed.includes(ctx.params.algorithm as HashAlgorithm)
      ? (ctx.params.algorithm as HashAlgorithm)
      : "sha256";
    const mode: HashMode = ctx.params.mode === "eachLine" || ctx.params.mode === "random" ? ctx.params.mode : "whole";
    return {
      output: hashText(ctx.input, algorithm, mode, ctx.params.count),
    };
  },
};

export const parseUrlCommand: CommandDefinition = {
  id: "textPowerTools.parseUrl",
  cliName: "cmd-parse-url",
  lineBased: false,
  title: "URL & Query Dissector",
  category: "EncodeDecode",
  kind: "transform",
  customView: "optionList",
  keywords: ["url", "query", "parse", "dissect", "params", "utm", "tracking", "strip", "json", "link"],
  parameters: [
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "toJson",
      options: [
        { title: "URL → JSON breakdown", value: "toJson" },
        { title: "Query string → JSON", value: "queryToJson" },
        { title: "JSON → URL / Query string", value: "jsonToUrl" },
        { title: "Strip tracking params (UTM, fbclid…)", value: "stripTracking" },
      ],
    },
  ],
  execute: (ctx) => {
    const allowed: ParseUrlMode[] = ["toJson", "queryToJson", "jsonToUrl", "stripTracking"];
    const mode: ParseUrlMode = allowed.includes(ctx.params.mode as ParseUrlMode)
      ? (ctx.params.mode as ParseUrlMode)
      : "toJson";
    return parseAndTransformUrl(ctx.input, mode);
  },
};

export const ENCODE_COMMANDS: CommandDefinition[] = [
  base64Command,
  urlEncodeDecodeCommand,
  htmlXmlEntitiesCommand,
  jwtCommand,
  jsonEscapeCommand,
  escapeQuotesCommand,
  unicodeEscapesCommand,
  hashTextCommand,
  parseUrlCommand,
];
