import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { trimLinesCommand } from "./lib/registry/sanitize";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdTrimLines }>) {
  return <DirectCommand command={trimLinesCommand} inlineArguments={props.arguments} />;
}
