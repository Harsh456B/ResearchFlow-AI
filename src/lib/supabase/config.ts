export type SupabasePublicConfig = {
  url: string;
  publishableKey: string;
  siteUrl: string;
};

export function getSupabasePublicConfig(): SupabasePublicConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

  if (!url || !publishableKey) return null;
  try {
    const parsedUrl = new URL(url);
    if ((parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") || parsedUrl.username || parsedUrl.password) return null;
  } catch {
    return null;
  }
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000";
  try {
    const parsedSiteUrl = new URL(siteUrl);
    if ((parsedSiteUrl.protocol !== "https:" && parsedSiteUrl.protocol !== "http:") || parsedSiteUrl.username || parsedSiteUrl.password) return null;
  } catch {
    return null;
  }
  return { url, publishableKey, siteUrl };
}
