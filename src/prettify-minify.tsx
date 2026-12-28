import { CommandBrowser, CommandBrowserCustomViews } from "./components/CommandBrowser";
import { OptionListView } from "./components/OptionListView";
import { PRETTIFY_COMMANDS } from "./lib/registry/prettify";

const CUSTOM_VIEWS: CommandBrowserCustomViews = {
  renderOptionList: (props) => <OptionListView {...props} />,
};

export default function Command() {
  return <CommandBrowser commands={PRETTIFY_COMMANDS} customViews={CUSTOM_VIEWS} />;
}
