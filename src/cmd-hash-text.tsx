import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { hashTextCommand } from "./lib/registry/encode";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdHashText }>) {
  return <DirectCommand command={hashTextCommand} inlineArguments={props.arguments} />;
}
