import { TablePaddingMode, formatContentAsTable } from "../../transforms/format/table";
import { CommandDefinition } from "../../types";

export const formatContentAsTableCommand: CommandDefinition = {
  id: "textPowerTools.formatContentAsTable",
  cliName: "cmd-format-content-as-table",
  title: "Format as Table",
  category: "Format",
  kind: "transform",
  keywords: ["table", "align", "csv", "tsv", "pipe", "semicolon", "markdown", "gfm"],
  parameters: [
    {
      name: "delimiter",
      label: "Delimiter (or \\t for tab)",
      type: "text",
      defaultValue: "|",
      placeholder: "| , ; or \\t",
      required: false,
    },
    {
      name: "padding",
      label: "Padding",
      type: "select",
      defaultValue: "padded",
      options: [
        { title: "Pad around delimiter", value: "padded" },
        { title: "Compact", value: "compact" },
        { title: "Markdown table (GFM)", value: "markdown" },
      ],
    },
  ],
  execute: (ctx) => {
    const raw = ctx.params.delimiter || "|";
    const delimiter = raw === "\\t" ? "\t" : raw;
    const mode: TablePaddingMode =
      ctx.params.padding === "compact" ? "compact" : ctx.params.padding === "markdown" ? "markdown" : "padded";
    return { output: formatContentAsTable(ctx.input, delimiter, mode) };
  },
};
