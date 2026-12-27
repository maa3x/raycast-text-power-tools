import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { truncateLinesCommand } from "./lib/registry/sanitize";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdTruncateLines }>) {
  return <DirectCommand command={truncateLinesCommand} inlineArguments={props.arguments} />;
}
