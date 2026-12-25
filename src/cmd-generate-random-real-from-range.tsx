import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";

export default function Command(props: LaunchProps<{ arguments: Record<string, string> }>) {
  return <DirectCommand commandId="textPowerTools.generateRandomRealFromRange" inlineArguments={props.arguments} />;
}
