import {
  UnicodeNormalizeForm,
  UnicodeNormalizeReport,
  formatUnicodeNormalizationChanges,
  unicodeNormalizeLines,
} from "../../transforms/sanitize/unicodeNormalize";
import { CommandDefinition } from "../../types";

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
    {
      name: "report",
      label: "Report",
      type: "select",
      defaultValue: "transformed",
      inline: false,
      options: [
        { title: "Transformed text", value: "transformed" },
        { title: "Changed characters only", value: "changedOnly" },
      ],
    },
  ],
  execute: (ctx) => {
    const form = (ctx.params.form as UnicodeNormalizeForm) || "nfc";
    const report: UnicodeNormalizeReport = ctx.params.report === "changedOnly" ? "changedOnly" : "transformed";
    if (report === "changedOnly") {
      const { output, changeCount } = formatUnicodeNormalizationChanges(ctx.input, form);
      return {
        output,
        message: `${changeCount} changed character${changeCount === 1 ? "" : "s"}`,
      };
    }
    return {
      output: unicodeNormalizeLines(ctx.input, form, report),
    };
  },
};
