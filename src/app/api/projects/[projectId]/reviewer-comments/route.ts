import { NextRequest } from "next/server";
import { GET as listComments, POST as addComment } from "@/app/api/reviewer-comments/route";

export async function GET(request: NextRequest, { params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const url = new URL(request.url);
  url.searchParams.set("projectId", projectId);
  return listComments(new NextRequest(url, request));
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const url = new URL(request.url);
  url.searchParams.set("projectId", projectId);
  return addComment(new NextRequest(url, { method: request.method, headers: request.headers, body: await request.text() }));
}
