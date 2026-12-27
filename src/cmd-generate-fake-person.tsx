import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { generateFakePersonCommand } from "./lib/registry/generateFake";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdGenerateFakePerson }>) {
  return <DirectCommand command={generateFakePersonCommand} inlineArguments={props.arguments} />;
}
