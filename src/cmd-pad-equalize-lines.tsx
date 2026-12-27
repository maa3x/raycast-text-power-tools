import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { padEqualizeLinesCommand } from "./lib/registry/format";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdPadEqualizeLines }>) {
  return <DirectCommand command={padEqualizeLinesCommand} inlineArguments={props.arguments} />;
}
