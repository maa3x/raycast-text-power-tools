import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { generateFakeDateTimeCommand } from "./lib/registry/generateFake";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdGenerateFakeDateTime }>) {
  return <DirectCommand command={generateFakeDateTimeCommand} inlineArguments={props.arguments} />;
}
