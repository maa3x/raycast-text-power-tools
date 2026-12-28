import { UnicodeNormalizeForm, unicodeNormalizeLines } from "../../transforms/sanitize/unicodeNormalize";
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
  ],
  execute: (ctx) => ({
    output: unicodeNormalizeLines(ctx.input, (ctx.params.form as UnicodeNormalizeForm) || "nfc"),
  }),
};
