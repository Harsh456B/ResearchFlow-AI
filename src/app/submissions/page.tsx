import { SubmissionManager } from "@/components/submissions";
import { Workspace } from "@/components/workspace";

export default function Page() {
  return <Workspace active="Submissions"><SubmissionManager /></Workspace>;
}
