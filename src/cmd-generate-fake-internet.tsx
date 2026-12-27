import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { generateFakeInternetCommand } from "./lib/registry/generateFake";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdGenerateFakeInternet }>) {
  return <DirectCommand command={generateFakeInternetCommand} inlineArguments={props.arguments} />;
}
