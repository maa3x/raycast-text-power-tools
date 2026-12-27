import { CommandDefinition } from "../types";
import { ExtractPatternType, extractInformation, extractPatterns } from "../transforms/extract";
import { evaluateRegex } from "../transforms/regexTest";

export const extractInformationCommand: CommandDefinition = {
  id: "textPowerTools.extractInformation",
  cliName: "cmd-extract-information",
  title: "Extract Info (Regex)",
  category: "Extract",
  kind: "transform",
  keywords: ["regex", "extract", "capture", "replace"],
  parameters: [
    {
      name: "filter",
      label: "Filter Regex",
      type: "text",
      placeholder: "e.g. id=(\\d+)",
      required: true,
      historyKey: "history.extractInfo-filter",
    },
    {
      name: "replacement",
      label: "Replacement Rule",
      type: "text",
      placeholder: "e.g. $1",
      required: true,
      historyKey: "history.extractInfo-replacement",
    },
  ],
  execute: (ctx) => extractInformation(ctx.input, ctx.params.filter ?? "", ctx.params.replacement ?? "", ctx.settings),
};

export const extractPatternsCommand: CommandDefinition = {
  id: "textPowerTools.extractPatterns",
  cliName: "cmd-extract-patterns",
  title: "Extract Patterns",
  category: "Extract",
  kind: "transform",
  customView: "optionList",
  keywords: ["extract", "email", "url", "ip", "ipv4", "ipv6", "number", "date", "path", "mention", "hashtag"],
  parameters: [
    {
      name: "pattern",
      label: "Pattern",
      type: "select",
      defaultValue: "emails",
      required: true,
      options: [
        { title: "Emails", value: "emails" },
        { title: "URLs", value: "urls" },
        { title: "IP Addresses (IPv4 & IPv6)", value: "ips" },
        { title: "Numbers", value: "numbers" },
        { title: "Dates", value: "dates" },
        { title: "File Paths (Unix & Windows)", value: "filepaths" },
        { title: "Mentions (@handle)", value: "mentions" },
        { title: "Hashtags (#tag)", value: "hashtags" },
      ],
    },
    {
      name: "unique",
      label: "Unique Only",
      type: "select",
      defaultValue: "no",
      options: [
        { title: "No (keep duplicates)", value: "no" },
        { title: "Yes (deduplicate)", value: "yes" },
      ],
    },
  ],
  execute: (ctx) =>
    extractPatterns(ctx.input, (ctx.params.pattern as ExtractPatternType) || "emails", ctx.params.unique === "yes"),
};

export const regexTesterCommand: CommandDefinition = {
  id: "textPowerTools.regexTester",
  cliName: "cmd-regex-tester",
  lineBased: false,
  title: "Interactive Regex Tester",
  category: "Extract",
  kind: "transform",
  customView: "regexTester",
  keywords: ["regex", "regexp", "test", "tester", "match", "groups", "capture", "playground", "pattern", "debug"],
  parameters: [],
  execute: (ctx) => {
    const pattern = ctx.params.pattern ?? "";
    const flags = ctx.params.flags ?? "gm";
    if (!pattern) {
      return { output: "", message: "Open Interactive Regex Tester to type a pattern live" };
    }
    const res = evaluateRegex(ctx.input, pattern, flags);
    if (res.error) {
      throw new Error(`Invalid regex: ${res.error}`);
    }
    return {
      output: res.matches.map((m) => m.match).join("\n"),
      message: `${res.matches.length} match${res.matches.length === 1 ? "" : "es"}`,
    };
  },
};

export const EXTRACT_COMMANDS: CommandDefinition[] = [
  extractInformationCommand,
  extractPatternsCommand,
  regexTesterCommand,
];
