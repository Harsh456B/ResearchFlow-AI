import { CitationManager } from "@/components/citations";
import { Workspace } from "@/components/workspace";

export default function Page() {
  return <Workspace active="Citations"><CitationManager /></Workspace>;
}
