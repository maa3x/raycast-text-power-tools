import { CommandBrowser, CommandBrowserCustomViews } from "./components/CommandBrowser";
import { OptionListView } from "./components/OptionListView";
import { GENERATE_COMMANDS } from "./lib/registry/generate";
import { GENERATE_FAKE_COMMANDS } from "./lib/registry/generateFake";

const COMMANDS = [...GENERATE_COMMANDS, ...GENERATE_FAKE_COMMANDS];

const CUSTOM_VIEWS: CommandBrowserCustomViews = {
  renderOptionList: (props) => <OptionListView {...props} />,
};

export default function Command() {
  return <CommandBrowser commands={COMMANDS} customViews={CUSTOM_VIEWS} />;
}
