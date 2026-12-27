import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { sortJsonKeysCommand } from "./lib/registry/sort";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdSortJsonKeys }>) {
  return <DirectCommand command={sortJsonKeysCommand} inlineArguments={props.arguments} />;
}
