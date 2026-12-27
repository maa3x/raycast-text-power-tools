import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { generateRandomNumberCommand } from "./lib/registry/generate";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdGenerateRandomNumber }>) {
  return <DirectCommand command={generateRandomNumberCommand} inlineArguments={props.arguments} />;
}
