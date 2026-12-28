import { SortMethod, sortLines } from "../../transforms/sort/sortLines";
import { transformParagraphs } from "../../transforms/sort/basic";
import { CommandDefinition } from "../../types";

export const sortLinesCommand: CommandDefinition = {
  id: "textPowerTools.sortLines",
  cliName: "cmd-sort-lines",
  title: "Sort Lines",
  category: "Sort",
  kind: "transform",
  customView: "optionList",
  keywords: ["sort", "alphabetical", "natural", "semver", "ip", "cidr", "decimal", "hex", "length", "word", "grapheme"],
  parameters: [
    {
      name: "method",
      label: "Sort Method",
      type: "select",
      defaultValue: "caseSensitive",
      requireInlineSelection: true,
      options: [
        { title: "Case-sensitive", value: "caseSensitive" },
        { title: "Alphabetical (case-insensitive)", value: "alphabeticalInsensitive" },
        { title: "Natural (numeric-aware)", value: "natural" },
        { title: "Length (case-sensitive)", value: "lengthCaseSensitive" },
        { title: "Length (case-insensitive)", value: "lengthCaseInsensitive" },
        { title: "Word count", value: "wordCount" },
        { title: "Grapheme count", value: "graphemeCount" },
        { title: "Last word", value: "lastWord" },
        { title: "Semver", value: "semver" },
        { title: "IP address / CIDR", value: "ipAddress" },
        { title: "Decimal value", value: "decimal" },
        { title: "Hexadecimal value", value: "hexadecimal" },
      ],
    },
    {
      name: "direction",
      label: "Direction",
      type: "select",
      defaultValue: "ascending",
      options: [
        { title: "Ascending", value: "ascending" },
        { title: "Descending", value: "descending" },
      ],
    },
    {
      name: "scope",
      label: "Sort",
      type: "select",
      defaultValue: "all",
      inline: false,
      options: [
        { title: "All Lines", value: "all" },
        { title: "Within Each Paragraph", value: "paragraphs" },
      ],
    },
  ],
  execute: (ctx) => {
    const sort = (input: string) =>
      sortLines(
        input,
        (ctx.params.method as SortMethod) || "caseSensitive",
        ctx.params.direction === "descending" ? "descending" : "ascending",
        1,
        ctx.settings.customLocale || undefined,
      );
    return { output: ctx.params.scope === "paragraphs" ? transformParagraphs(ctx.input, sort) : sort(ctx.input) };
  },
};
