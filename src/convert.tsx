import { CommandBrowser, CommandBrowserCustomViews } from "./components/CommandBrowser";
import { OptionListView } from "./components/OptionListView";
import { CONVERT_COMMANDS } from "./lib/registry/convert";

const CUSTOM_VIEWS: CommandBrowserCustomViews = {
  renderOptionList: (props) => <OptionListView {...props} />,
};

export default function Command() {
  return <CommandBrowser commands={CONVERT_COMMANDS} customViews={CUSTOM_VIEWS} />;
}
