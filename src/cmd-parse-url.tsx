import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { parseUrlCommand } from "./lib/registry/encode";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdParseUrl }>) {
  return <DirectCommand command={parseUrlCommand} inlineArguments={props.arguments} />;
}
