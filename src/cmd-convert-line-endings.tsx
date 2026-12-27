import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { convertLineEndingsCommand } from "./lib/registry/convert";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdConvertLineEndings }>) {
  return <DirectCommand command={convertLineEndingsCommand} inlineArguments={props.arguments} />;
}
