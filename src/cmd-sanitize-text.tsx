import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { sanitizeTextCommand } from "./lib/registry/sanitize";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdSanitizeText }>) {
  return <DirectCommand command={sanitizeTextCommand} inlineArguments={props.arguments} />;
}
