import { CommandDefinition } from "../../types";

export const clearFilterHistoryCommand: CommandDefinition = {
  id: "textPowerTools.clearFilterHistory",
  cliName: "cmd-clear-filter-history",
  title: "Clear Filter & Extract History",
  category: "Filter",
  kind: "clearHistory",
  keywords: ["clear", "history", "reset"],
  historyKeys: ["history.filterText-string", "history.extractInfo-filter", "history.extractInfo-replacement"],
};
