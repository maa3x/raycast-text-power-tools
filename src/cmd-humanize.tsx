import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { humanizeCommand } from "./lib/registry/convert";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdHumanize }>) {
  return <DirectCommand command={humanizeCommand} inlineArguments={props.arguments} />;
}
