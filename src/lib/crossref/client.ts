import "server-only";

export type CrossrefMetadata = {
  title: string;
  authors: string;
  year: number | null;
  journal: string | null;
  volume: string | null;
  issue: string | null;
  pages: string | null;
  doi: string;
  url: string | null;
};

export type CitationForComparison = Partial<Omit<CrossrefMetadata, "doi">> & {
  doi?: string | null;
};

export type CrossrefLookup = { status: "matched" | "mismatch"; metadata: CrossrefMetadata } | { status: "not_found" | "unavailable"; metadata: null };

export function normalizeDoi(value: string) {
  return value.trim().replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, "").replace(/^doi:\s*/i, "").trim().toLowerCase();
}

function asText(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function firstTitle(value: unknown) {
  return Array.isArray(value) ? asText(value[0]) : asText(value);
}

function publicationYear(message: Record<string, unknown>) {
  for (const key of ["published-print", "published-online", "issued", "created"]) {
    const event = message[key] as { "date-parts"?: unknown[][] } | undefined;
    const year = event?.["date-parts"]?.[0]?.[0];
    if (typeof year === "number" && Number.isInteger(year) && year >= 1000 && year <= 9999) return year;
  }
  return null;
}

function toMetadata(value: unknown): CrossrefMetadata | null {
  if (!value || typeof value !== "object") return null;
  const message = value as Record<string, unknown>;
  const doi = asText(message.DOI);
  const title = firstTitle(message.title);
  if (!doi || !title) return null;
  const authors = Array.isArray(message.author) ? message.author.map((author) => {
    if (!author || typeof author !== "object") return "";
    const person = author as Record<string, unknown>;
    return [asText(person.given), asText(person.family)].filter(Boolean).join(" ");
  }).filter(Boolean).join(", ") : "";
  return {
    title,
    authors,
    year: publicationYear(message),
    journal: firstTitle(message["container-title"]),
    volume: asText(message.volume),
    issue: asText(message.issue),
    pages: asText(message.page),
    doi: normalizeDoi(doi),
    url: asText(message.URL),
  };
}

function comparable(value: string | number | null | undefined) {
  return typeof value === "string" ? value.trim().toLocaleLowerCase() : value ?? null;
}

export function compareCitation(current: CitationForComparison | undefined, metadata: CrossrefMetadata): "matched" | "mismatch" {
  if (!current) return "matched";
  const fields: (keyof CrossrefMetadata)[] = ["title", "authors", "year", "journal", "volume", "issue", "pages", "doi", "url"];
  return fields.some((field) => {
    const value = current[field];
    return value !== undefined && value !== null && value !== "" && comparable(value) !== comparable(metadata[field]);
  }) ? "mismatch" : "matched";
}

export async function lookupCrossrefDoi(
  inputDoi: string,
  current?: CitationForComparison,
  fetcher: typeof fetch = fetch,
): Promise<CrossrefLookup> {
  const doi = normalizeDoi(inputDoi);
  if (!/^10\.\d{4,9}\/\S+$/i.test(doi)) return { status: "unavailable", metadata: null };
  const doiPath = doi.split("/").map((part) => encodeURIComponent(part)).join("/");
  const url = new URL(`https://api.crossref.org/works/doi/${doiPath}`);
  const mailto = process.env.CROSSREF_MAILTO;
  if (mailto) url.searchParams.set("mailto", mailto);
  try {
    const response = await fetcher(url, {
      headers: { Accept: "application/json", "User-Agent": "ResearchFlow-AI/0.1 (Crossref DOI metadata lookup)" },
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (response.status === 404) return { status: "not_found", metadata: null };
    if (!response.ok) return { status: "unavailable", metadata: null };
    const body: unknown = await response.json();
    const item = body && typeof body === "object" ? (body as { message?: unknown }).message : null;
    const metadata = toMetadata(item);
    if (!metadata || normalizeDoi(metadata.doi) !== doi) return { status: "unavailable", metadata: null };
    return { status: compareCitation(current, metadata), metadata };
  } catch {
    return { status: "unavailable", metadata: null };
  }
}
