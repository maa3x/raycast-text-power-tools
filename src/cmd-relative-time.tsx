import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { relativeTimeCommand } from "./lib/registry/convert";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdRelativeTime }>) {
  return <DirectCommand command={relativeTimeCommand} inlineArguments={props.arguments} />;
}
