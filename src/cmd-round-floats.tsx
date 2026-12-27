import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { roundFloatsCommand } from "./lib/registry/convert";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdRoundFloats }>) {
  return <DirectCommand command={roundFloatsCommand} inlineArguments={props.arguments} />;
}
