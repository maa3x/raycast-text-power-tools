import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { generateFakeLocationCommand } from "./lib/registry/generateFake";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdGenerateFakeLocation }>) {
  return <DirectCommand command={generateFakeLocationCommand} inlineArguments={props.arguments} />;
}
