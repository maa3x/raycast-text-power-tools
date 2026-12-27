import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { convertIndentationCommand } from "./lib/registry/convert";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdConvertIndentation }>) {
  return <DirectCommand command={convertIndentationCommand} inlineArguments={props.arguments} />;
}
