import { CommandBrowser, CommandBrowserCustomViews } from "./components/CommandBrowser";
import { OptionListView } from "./components/OptionListView";
import { RegexTesterView } from "./components/RegexTesterView";
import { EXTRACT_COMMANDS } from "./lib/registry/extract";

const CUSTOM_VIEWS: CommandBrowserCustomViews = {
  renderOptionList: (props) => <OptionListView {...props} />,
  renderRegexTester: (props) => <RegexTesterView {...props} />,
};

export default function Command() {
  return <CommandBrowser commands={EXTRACT_COMMANDS} customViews={CUSTOM_VIEWS} />;
}
