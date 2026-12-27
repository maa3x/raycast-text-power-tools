import { LaunchProps } from "@raycast/api";
import { TextSlotsDirectCommand } from "./components/TextSlotsView";
import { setTextSlotCommand } from "./lib/registry/slots";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdSetTextSlot }>) {
  return <TextSlotsDirectCommand command={setTextSlotCommand} inlineArguments={props.arguments} />;
}
