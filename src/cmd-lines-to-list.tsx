import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { linesToListCommand } from "./lib/registry/format";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdLinesToList }>) {
  return <DirectCommand command={linesToListCommand} inlineArguments={props.arguments} />;
}
