import { ExtractPatternType, extractPatterns } from "../../transforms/extract";
import { CommandDefinition } from "../../types";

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
