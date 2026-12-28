import { CommandBrowser, CommandBrowserCustomViews } from "./components/CommandBrowser";
import { OptionListView } from "./components/OptionListView";
import { SORT_COMMANDS } from "./lib/registry/sort";

const CUSTOM_VIEWS: CommandBrowserCustomViews = {
  renderOptionList: (props) => <OptionListView {...props} />,
};

export default function Command() {
  return <CommandBrowser commands={SORT_COMMANDS} customViews={CUSTOM_VIEWS} />;
}
