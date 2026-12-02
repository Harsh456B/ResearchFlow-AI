import { DeadlineManager } from "@/components/deadlines";
import { Workspace } from "@/components/workspace";

export default function Page() {
  return <Workspace active="Deadlines"><DeadlineManager /></Workspace>;
}
