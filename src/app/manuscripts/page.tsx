import Link from "next/link";
import { ManuscriptList } from "@/components/manuscripts";
import { Workspace } from "@/components/workspace";

export default async function Page({ searchParams }: { searchParams: Promise<{ created?: string }> }) {
  const params = await searchParams;
  return <Workspace active="Manuscripts"><div className="section-heading section-heading-row"><div><div className="eyebrow">RESEARCHFLOW WORKSPACE</div><h1>Manuscripts</h1><p>Track active papers, drafts, and the work that moves them forward.</p></div><Link className="primary-button" href="/manuscripts/new">＋ New manuscript</Link></div><ManuscriptList createOnLoad={params.created === "1"} /></Workspace>;
}
