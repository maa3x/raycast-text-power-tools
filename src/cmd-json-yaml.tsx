import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { jsonYamlCommand } from "./lib/registry/jsonYaml";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdJsonYaml }>) {
  return <DirectCommand command={jsonYamlCommand} inlineArguments={props.arguments} />;
}
