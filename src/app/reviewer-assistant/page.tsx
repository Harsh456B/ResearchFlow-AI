import { ReviewerAssistant } from "@/components/reviewer-assistant";
import { Workspace } from "@/components/workspace";

export default function Page() {
  const provider = process.env.AI_PROVIDER === "groq" ? "groq" : "openai";
  return <Workspace active="AI Reviewer Assistant"><ReviewerAssistant provider={provider} /></Workspace>;
}
