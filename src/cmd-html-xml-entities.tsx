import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { htmlXmlEntitiesCommand } from "./lib/registry/encode";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdHtmlXmlEntities }>) {
  return <DirectCommand command={htmlXmlEntitiesCommand} inlineArguments={props.arguments} />;
}
