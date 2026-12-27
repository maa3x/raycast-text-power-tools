import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { convertDateTimeCommand } from "./lib/registry/convert";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdConvertDateTime }>) {
  return <DirectCommand command={convertDateTimeCommand} inlineArguments={props.arguments} />;
}
