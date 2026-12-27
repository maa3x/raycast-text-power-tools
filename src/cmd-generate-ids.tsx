import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { generateIdsCommand } from "./lib/registry/generate";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdGenerateIds }>) {
  return <DirectCommand command={generateIdsCommand} inlineArguments={props.arguments} />;
}
