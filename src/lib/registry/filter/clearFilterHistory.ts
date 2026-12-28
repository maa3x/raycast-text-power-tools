import { CommandDefinition } from "../../types";

export const clearFilterHistoryCommand: CommandDefinition = {
  id: "textPowerTools.clearFilterHistory",
  cliName: "cmd-clear-filter-history",
  title: "Clear Filter & Extract History",
  category: "Filter",
  kind: "clearHistory",
  keywords: ["clear", "history", "reset"],
  historyKeys: ["history.filterText-string", "history.extractInfo-filter", "history.extractInfo-replacement"],
  parameters: [
    {
      name: "scope",
      label: "Scope",
      type: "select",
      inline: false,
      requireExplicitValue: true,
      defaultValue: "both",
      options: [
        { title: "Filter & Extract History", value: "both" },
        { title: "Filter History Only", value: "filter" },
        { title: "Extract History Only", value: "extract" },
      ],
    },
    {
      name: "olderThanDays",
      label: "Older Than Days (0 = all)",
      type: "number",
      inline: false,
      defaultValue: "0",
      placeholder: "0",
    },
  ],
};
