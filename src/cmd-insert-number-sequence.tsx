import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { insertNumberSequenceCommand } from "./lib/registry/generate";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdInsertNumberSequence }>) {
  return <DirectCommand command={insertNumberSequenceCommand} inlineArguments={props.arguments} />;
}
