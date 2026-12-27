import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { extractPatternsCommand } from "./lib/registry/extract";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdExtractPatterns }>) {
  return <DirectCommand command={extractPatternsCommand} inlineArguments={props.arguments} />;
}
