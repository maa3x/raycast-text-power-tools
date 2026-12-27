import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { escapeQuotesCommand } from "./lib/registry/encode";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdEscapeQuotes }>) {
  return <DirectCommand command={escapeQuotesCommand} inlineArguments={props.arguments} />;
}
