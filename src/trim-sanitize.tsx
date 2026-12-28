import { CommandBrowser, CommandBrowserCustomViews } from "./components/CommandBrowser";
import { OptionListView } from "./components/OptionListView";
import { SANITIZE_COMMANDS } from "./lib/registry/sanitize";

const CUSTOM_VIEWS: CommandBrowserCustomViews = {
  renderOptionList: (props) => <OptionListView {...props} />,
};

export default function Command() {
  return <CommandBrowser commands={SANITIZE_COMMANDS} customViews={CUSTOM_VIEWS} />;
}
