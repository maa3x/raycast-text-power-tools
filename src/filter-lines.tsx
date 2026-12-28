import { CommandBrowser, CommandBrowserCustomViews } from "./components/CommandBrowser";
import { OptionListView } from "./components/OptionListView";
import { FILTER_COMMANDS } from "./lib/registry/filter";
import { ADVANCED_COMMANDS } from "./lib/registry/advanced";

const COMMANDS = [...FILTER_COMMANDS, ...ADVANCED_COMMANDS.filter((c) => c.category === "Filter")];

const CUSTOM_VIEWS: CommandBrowserCustomViews = {
  renderOptionList: (props) => <OptionListView {...props} />,
};

export default function Command() {
  return <CommandBrowser commands={COMMANDS} customViews={CUSTOM_VIEWS} />;
}
