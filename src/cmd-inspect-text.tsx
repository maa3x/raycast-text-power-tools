import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { inspectTextCommand } from "./lib/registry/count";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdInspectText }>) {
  return <DirectCommand command={inspectTextCommand} inlineArguments={props.arguments} />;
}
