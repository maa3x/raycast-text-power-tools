import { CommandBrowser, CommandBrowserCustomViews } from "./components/CommandBrowser";
import { OptionListView } from "./components/OptionListView";
import { ConvertCaseView } from "./components/ConvertCaseView";
import { CASE_COMMANDS } from "./lib/registry/case";

const CUSTOM_VIEWS: CommandBrowserCustomViews = {
  renderOptionList: (props) => <OptionListView {...props} />,
  renderConvertCase: (props) => <ConvertCaseView {...props} />,
};

export default function Command() {
  return <CommandBrowser commands={CASE_COMMANDS} customViews={CUSTOM_VIEWS} />;
}
