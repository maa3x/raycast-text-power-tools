import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { jwtCommand } from "./lib/registry/encode";

export default function Command(props: LaunchProps<{ arguments: Arguments.CmdJwt }>) {
  return <DirectCommand command={jwtCommand} inlineArguments={props.arguments} />;
}
