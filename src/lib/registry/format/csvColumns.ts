import { CsvColumnOperation, transformCsvColumns } from "../../transforms/csv";
import { CommandDefinition } from "../../types";

export const csvColumnsCommand: CommandDefinition = {
  id: "textPowerTools.csvColumns",
  cliName: "cmd-csv-columns",
  title: "CSV Column Tools",
  category: "Format",
  kind: "transform",
  lineBased: false,
  keywords: ["csv", "columns", "reorder", "select", "remove", "drop", "rename", "rfc4180", "table"],
  parameters: [
    {
      name: "operation",
      label: "Operation",
      type: "select",
      defaultValue: "selectReorder",
      requireInlineSelection: true,
      options: [
        { title: "Select / Reorder columns", value: "selectReorder" },
        { title: "Remove columns", value: "remove" },
        { title: "Rename columns", value: "rename" },
      ],
    },
    {
      name: "columns",
      label: "Columns / Rename Map",
      type: "text",
      required: true,
      placeholder: "e.g. 2,1 or id,name or old=new",
    },
  ],
  execute: (ctx) => {
    const opRaw = ctx.params.operation;
    const operation: CsvColumnOperation = opRaw === "remove" || opRaw === "rename" ? opRaw : "selectReorder";
    return { output: transformCsvColumns(ctx.input, operation, ctx.params.columns ?? "") };
  },
};
