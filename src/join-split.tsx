import { CommandBrowser } from "./components/CommandBrowser";
import { JOIN_SPLIT_COMMANDS } from "./lib/registry/joinSplit";

export default function Command() {
  return <CommandBrowser commands={JOIN_SPLIT_COMMANDS} />;
}
