import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { jsonTransformCommand } from "./lib/registry/convert";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdJsonTransform }>) {
  return <DirectCommand command={jsonTransformCommand} inlineArguments={props.arguments} />;
}
