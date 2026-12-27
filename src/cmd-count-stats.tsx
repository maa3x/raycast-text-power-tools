import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { countStatsCommand } from "./lib/registry/count";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdCountStats }>) {
  return <DirectCommand command={countStatsCommand} inlineArguments={props.arguments} />;
}
