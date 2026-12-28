import { runNoViewCommand } from "./components/executor";
import { clearFilterHistoryCommand } from "./lib/registry/filter/clearFilterHistory";

export default async function Command() {
  await runNoViewCommand(clearFilterHistoryCommand);
}
