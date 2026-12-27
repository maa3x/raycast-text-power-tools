import { ConvertCaseView } from "./components/ConvertCaseView";
import { convertCaseToCaseCommand } from "./lib/registry/case";

export default function Command() {
  return <ConvertCaseView command={convertCaseToCaseCommand} />;
}
