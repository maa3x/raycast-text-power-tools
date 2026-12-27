import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { redactObfuscateCommand } from "./lib/registry/sanitize";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdRedactObfuscate }>) {
  return <DirectCommand command={redactObfuscateCommand} inlineArguments={props.arguments} />;
}
