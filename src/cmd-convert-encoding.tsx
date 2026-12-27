import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { convertEncodingCommand } from "./lib/registry/convert";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdConvertEncoding }>) {
  return <DirectCommand command={convertEncodingCommand} inlineArguments={props.arguments} />;
}
