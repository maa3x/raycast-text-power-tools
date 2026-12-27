import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { convertNumberBaseCommand } from "./lib/registry/convert";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdConvertNumberBase }>) {
  return <DirectCommand command={convertNumberBaseCommand} inlineArguments={props.arguments} />;
}
