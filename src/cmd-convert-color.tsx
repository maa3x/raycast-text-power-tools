import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { convertColorCommand } from "./lib/registry/convert";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdConvertColor }>) {
  return <DirectCommand command={convertColorCommand} inlineArguments={props.arguments} />;
}
