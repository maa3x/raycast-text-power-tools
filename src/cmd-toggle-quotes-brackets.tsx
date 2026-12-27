import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { toggleQuotesBracketsCommand } from "./lib/registry/format";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdToggleQuotesBrackets }>) {
  return <DirectCommand command={toggleQuotesBracketsCommand} inlineArguments={props.arguments} />;
}
