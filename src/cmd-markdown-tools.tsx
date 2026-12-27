import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { markdownToolsCommand } from "./lib/registry/convert";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdMarkdownTools }>) {
  return <DirectCommand command={markdownToolsCommand} inlineArguments={props.arguments} />;
}
