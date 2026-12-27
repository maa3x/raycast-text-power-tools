import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { prettifyMinifyCommand } from "./lib/registry/prettify";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdPrettifyMinify }>) {
  return <DirectCommand command={prettifyMinifyCommand} inlineArguments={props.arguments} />;
}
