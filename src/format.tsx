import { CommandBrowser, CommandBrowserCustomViews } from "./components/CommandBrowser";
import { OptionListView } from "./components/OptionListView";
import { FORMAT_COMMANDS } from "./lib/registry/format";

const CUSTOM_VIEWS: CommandBrowserCustomViews = {
  renderOptionList: (props) => <OptionListView {...props} />,
};

export default function Command() {
  return <CommandBrowser commands={FORMAT_COMMANDS} customViews={CUSTOM_VIEWS} />;
}
