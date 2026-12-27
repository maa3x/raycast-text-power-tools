import { RegexTesterView } from "./components/RegexTesterView";
import { regexTesterCommand } from "./lib/registry/extract";

export default function Command() {
  return <RegexTesterView command={regexTesterCommand} />;
}
