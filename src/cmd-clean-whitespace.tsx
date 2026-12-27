import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { cleanWhitespaceCommand } from "./lib/registry/sanitize";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdCleanWhitespace }>) {
  return <DirectCommand command={cleanWhitespaceCommand} inlineArguments={props.arguments} />;
}
