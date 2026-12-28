import { CommandBrowser, CommandBrowserCustomViews } from "./components/CommandBrowser";
import { OptionListView } from "./components/OptionListView";
import { ENCODE_COMMANDS } from "./lib/registry/encode";
import { JSON_YAML_COMMANDS } from "./lib/registry/jsonYaml";

const COMMANDS = [...ENCODE_COMMANDS, ...JSON_YAML_COMMANDS];

const CUSTOM_VIEWS: CommandBrowserCustomViews = {
  renderOptionList: (props) => <OptionListView {...props} />,
};

export default function Command() {
  return <CommandBrowser commands={COMMANDS} customViews={CUSTOM_VIEWS} />;
}
