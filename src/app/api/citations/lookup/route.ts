import { NextRequest, NextResponse } from "next/server";
import { citationLookupSchema } from "@/lib/schemas/citation";
import { lookupCrossrefDoi } from "@/lib/crossref/client";
import { createClient } from "@/lib/supabase/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

export async function POST(request: NextRequest) {
  if (!getSupabasePublicConfig()) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const supabase = await createClient();
  const { data: identity, error: identityError } = await supabase.auth.getClaims();
  if (identityError || typeof identity?.claims?.sub !== "string") return NextResponse.json({ error: "Sign in to look up DOI metadata." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
  const parsed = citationLookupSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid DOI to look up." }, { status: 400 });
  const result = await lookupCrossrefDoi(parsed.data.doi, parsed.data.current);
  return NextResponse.json(result);
}
