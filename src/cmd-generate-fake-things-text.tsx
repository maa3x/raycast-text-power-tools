import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { generateFakeThingsTextCommand } from "./lib/registry/generateFake";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdGenerateFakeThingsText }>) {
  return <DirectCommand command={generateFakeThingsTextCommand} inlineArguments={props.arguments} />;
}
