import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { sortLineWordsCommand } from "./lib/registry/sort";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdSortLineWords }>) {
  return <DirectCommand command={sortLineWordsCommand} inlineArguments={props.arguments} />;
}
