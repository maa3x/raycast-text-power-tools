import { parseIntParam } from "../params";
import { CommandDefinition } from "../types";
import { FindReplaceMode, findAndReplace } from "../transforms/findReplace";
import {
  CleanWhitespaceMode,
  RedactObfuscateMode,
  SanitizeTextMode,
  TruncatePosition,
  UnicodeNormalizeForm,
  cleanWhitespace,
  redactObfuscate,
  sanitizeText,
  trimLines,
  truncateLines,
  unicodeNormalizeLines,
} from "../transforms/sanitize";

export const trimLinesCommand: CommandDefinition = {
  id: "textPowerTools.trimLines",
  cliName: "cmd-trim-lines",
  title: "Trim Lines",
  category: "Sanitize",
  kind: "transform",
  customView: "optionList",
  keywords: ["trim", "leading", "trailing", "whitespace", "strip"],
  parameters: [
    {
      name: "direction",
      label: "Direction",
      type: "select",
      defaultValue: "both",
      options: [
        { title: "Start and end", value: "both" },
        { title: "Start only", value: "start" },
        { title: "End only", value: "end" },
      ],
    },
  ],
  execute: (ctx) => ({
    output: trimLines(ctx.input, (ctx.params.direction as "start" | "end" | "both") || "both"),
  }),
};

export const cleanWhitespaceCommand: CommandDefinition = {
  id: "textPowerTools.cleanWhitespace",
  cliName: "cmd-clean-whitespace",
  lineBased: false,
  title: "Clean Whitespace & Newlines",
  category: "Sanitize",
  kind: "transform",
  customView: "optionList",
  keywords: ["whitespace", "newlines", "collapse", "space", "empty", "blank", "surplus", "lines"],
  parameters: [
    {
      name: "mode",
      label: "Action",
      type: "select",
      defaultValue: "collapseSpaces",
      requireInlineSelection: true,
      options: [
        { title: "Replace whitespace with single space", value: "collapseSpaces" },
        { title: "Replace newlines & whitespace with space", value: "collapseAll" },
        { title: "Remove all whitespace characters", value: "removeWhitespace" },
        { title: "Remove new lines", value: "removeNewLines" },
        { title: "Trim lines and remove new lines", value: "trimAndRemoveNewLines" },
        { title: "Remove all empty lines", value: "removeEmptyAll" },
        { title: "Remove surplus empty lines", value: "removeEmptySurplus" },
        { title: "Remove all blank lines", value: "removeBlankAll" },
        { title: "Remove surplus blank lines", value: "removeBlankSurplus" },
      ],
    },
  ],
  execute: (ctx) => ({
    output: cleanWhitespace(ctx.input, (ctx.params.mode as CleanWhitespaceMode) || "collapseSpaces"),
  }),
};

export const sanitizeTextCommand: CommandDefinition = {
  id: "textPowerTools.sanitizeText",
  cliName: "cmd-sanitize-text",
  title: "Sanitize Text",
  category: "Sanitize",
  kind: "transform",
  customView: "optionList",
  keywords: ["sanitize", "strip", "html", "tags", "ansi", "control", "ascii", "diacritics", "accents", "latinize"],
  parameters: [
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "ansiAndControl",
      options: [
        { title: "ANSI escape codes & control chars", value: "ansiAndControl" },
        { title: "ANSI escape codes only", value: "ansi" },
        { title: "Control characters only", value: "control" },
        { title: "Strip HTML tags", value: "htmlTags" },
        { title: "Remove non-ASCII characters", value: "nonAscii" },
        { title: "Remove diacritics / accents", value: "diacritics" },
      ],
    },
  ],
  execute: (ctx) => ({
    output: sanitizeText(ctx.input, (ctx.params.mode as SanitizeTextMode) || "ansiAndControl"),
  }),
};

export const unicodeNormalizeCommand: CommandDefinition = {
  id: "textPowerTools.unicodeNormalize",
  cliName: "cmd-unicode-normalize",
  title: "Unicode Normalize",
  category: "Sanitize",
  kind: "transform",
  customView: "optionList",
  keywords: ["unicode", "normalize", "nfc", "nfd", "nfkc", "nfkd"],
  parameters: [
    {
      name: "form",
      label: "Form",
      type: "select",
      defaultValue: "nfc",
      required: true,
      options: [
        { title: "NFC", value: "nfc" },
        { title: "NFD", value: "nfd" },
        { title: "NFKC", value: "nfkc" },
        { title: "NFKD", value: "nfkd" },
      ],
    },
  ],
  execute: (ctx) => ({
    output: unicodeNormalizeLines(ctx.input, (ctx.params.form as UnicodeNormalizeForm) || "nfc"),
  }),
};

export const truncateLinesCommand: CommandDefinition = {
  id: "textPowerTools.truncateLines",
  cliName: "cmd-truncate-lines",
  title: "Truncate Lines",
  category: "Sanitize",
  kind: "transform",
  keywords: ["truncate", "shorten", "ellipsis", "cut", "max", "length", "clip"],
  parameters: [
    {
      name: "maxLength",
      label: "Max Length",
      type: "number",
      placeholder: "80",
      required: true,
    },
    {
      name: "position",
      label: "Position",
      type: "select",
      defaultValue: "end",
      options: [
        { title: "End", value: "end" },
        { title: "Start", value: "start" },
        { title: "Middle", value: "middle" },
      ],
    },
    {
      name: "ellipsis",
      label: "Ellipsis",
      type: "text",
      defaultValue: "...",
      placeholder: "...",
      required: false,
    },
  ],
  execute: (ctx) => ({
    output: truncateLines(
      ctx.input,
      parseIntParam(ctx.params.maxLength, 0, "Max length"),
      (ctx.params.position as TruncatePosition) || "end",
      ctx.params.ellipsis ?? "...",
    ),
  }),
};

export const redactObfuscateCommand: CommandDefinition = {
  id: "textPowerTools.redactObfuscate",
  cliName: "cmd-redact-obfuscate",
  title: "Redact / Obfuscate",
  category: "Sanitize",
  kind: "transform",
  keywords: ["redact", "obfuscate", "mask", "anonymize", "privacy", "email", "ip", "url", "secret"],
  parameters: [
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "redactAll",
      options: [
        { title: "Redact all (IP, email, URL)", value: "redactAll" },
        { title: "Redact emails", value: "redactEmail" },
        { title: "Redact IP addresses (IPv4 & IPv6)", value: "redactIp" },
        { title: "Redact URLs", value: "redactUrl" },
        { title: "Obfuscate words", value: "obfuscateWords" },
        { title: "Obfuscate characters", value: "obfuscateChars" },
      ],
    },
    {
      name: "replacement",
      label: "Replacement (for redact modes)",
      type: "text",
      defaultValue: "[REDACTED]",
      placeholder: "[REDACTED]",
      required: false,
    },
  ],
  execute: (ctx) => ({
    output: redactObfuscate(
      ctx.input,
      (ctx.params.mode as RedactObfuscateMode) || "redactAll",
      ctx.params.replacement ?? "[REDACTED]",
    ),
  }),
};

function parseFindReplaceMode(raw: string | undefined): FindReplaceMode {
  if (raw === "literalInsensitive" || raw === "regex" || raw === "regexInsensitive" || raw === "regexMultiline") {
    return raw;
  }
  return "literal";
}

export const findReplaceCommand: CommandDefinition = {
  id: "textPowerTools.findReplace",
  cliName: "cmd-find-replace",
  title: "Find & Replace",
  category: "Sanitize",
  kind: "transform",
  lineBased: false,
  keywords: ["find", "replace", "search", "substitute", "regex", "sed", "text"],
  parameters: [
    {
      name: "find",
      label: "Find",
      type: "text",
      placeholder: "Search text or regex",
      required: true,
      historyKey: "findReplace.find",
    },
    {
      name: "replace",
      label: "Replace",
      type: "text",
      placeholder: "Replacement (supports \\n, \\t, $1)",
      required: false,
      historyKey: "findReplace.replace",
    },
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "literal",
      options: [
        { title: "Literal (case-sensitive)", value: "literal" },
        { title: "Literal (case-insensitive)", value: "literalInsensitive" },
        { title: "Regex", value: "regex" },
        { title: "Regex (case-insensitive)", value: "regexInsensitive" },
        { title: "Regex (multiline)", value: "regexMultiline" },
      ],
    },
  ],
  execute: (ctx) =>
    findAndReplace(ctx.input, ctx.params.find ?? "", ctx.params.replace ?? "", parseFindReplaceMode(ctx.params.mode)),
};

export const SANITIZE_COMMANDS: CommandDefinition[] = [
  trimLinesCommand,
  cleanWhitespaceCommand,
  sanitizeTextCommand,
  unicodeNormalizeCommand,
  truncateLinesCommand,
  redactObfuscateCommand,
  findReplaceCommand,
];
