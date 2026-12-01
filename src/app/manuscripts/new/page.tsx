import Link from "next/link";
import { ManuscriptEditor } from "@/components/manuscripts";
import { Workspace } from "@/components/workspace";

export default function Page() {
  return <Workspace active="Manuscripts"><div className="section-heading"><Link href="/manuscripts" className="small-link">← All manuscripts</Link><h1>New manuscript</h1><p>Add the title, a short description, and its current stage.</p></div><ManuscriptEditor mode="create" /></Workspace>;
}
