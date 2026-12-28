import { CommandBrowser } from "./components/CommandBrowser";
import { FILTER_COMMANDS } from "./lib/registry/filter";

export default function Command() {
  return <CommandBrowser commands={FILTER_COMMANDS} />;
}
