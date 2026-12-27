import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { deduplicateLinesCommand } from "./lib/registry/count";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdDeduplicateLines }>) {
  return <DirectCommand command={deduplicateLinesCommand} inlineArguments={props.arguments} />;
}
