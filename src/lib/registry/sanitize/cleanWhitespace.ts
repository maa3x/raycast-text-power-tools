import { CleanWhitespaceMode, cleanWhitespace } from "../../transforms/sanitize/whitespace";
import { CommandDefinition } from "../../types";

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
