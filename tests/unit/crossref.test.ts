import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { compareCitation, lookupCrossrefDoi, normalizeDoi } from "@/lib/crossref/client";

const syntheticWork = {
  DOI: "10.5555/synthetic.2026.01",
  title: ["Synthetic public metadata fixture"],
  author: [{ given: "Avery", family: "Researcher" }, { family: "Example" }],
  "published-print": { "date-parts": [[2026, 4, 1]] },
  "container-title": ["Journal of Synthetic Tests"],
  volume: "12",
  issue: "3",
  page: "10-20",
  URL: "https://doi.org/10.5555/synthetic.2026.01",
};

function mockResponse(status: number, body?: unknown) {
  return { status, ok: status >= 200 && status < 300, json: async () => body } as Response;
}

describe("Crossref DOI lookup adapter", () => {
  beforeEach(() => { delete process.env.CROSSREF_MAILTO; });

  it("normalizes DOI URL and DOI prefix variants", () => {
    expect(normalizeDoi(" HTTPS://DOI.ORG/10.5555/Synthetic.2026.01 ")).toBe("10.5555/synthetic.2026.01");
    expect(normalizeDoi("doi: 10.5555/Synthetic.2026.01")).toBe("10.5555/synthetic.2026.01");
  });

  it("maps a mocked Crossref work and reports agreement", async () => {
    let requestedUrl = "";
    const fetcher = vi.fn(async (input: RequestInfo | URL) => { requestedUrl = String(input); return mockResponse(200, { message: syntheticWork }); });
    const result = await lookupCrossrefDoi("10.5555/synthetic.2026.01", undefined, fetcher);
    expect(result).toEqual({ status: "matched", metadata: {
      title: "Synthetic public metadata fixture", authors: "Avery Researcher, Example", year: 2026,
      journal: "Journal of Synthetic Tests", volume: "12", issue: "3", pages: "10-20",
      doi: "10.5555/synthetic.2026.01", url: "https://doi.org/10.5555/synthetic.2026.01",
    } });
    expect(fetcher).toHaveBeenCalledOnce();
    expect(requestedUrl).toBe("https://api.crossref.org/works/doi/10.5555/synthetic.2026.01");
  });

  it("marks populated field differences as mismatch without replacing user data", async () => {
    const fetcher = vi.fn(async () => mockResponse(200, { message: syntheticWork }));
    const result = await lookupCrossrefDoi("10.5555/synthetic.2026.01", { title: "Researcher's saved title" }, fetcher);
    expect(result.status).toBe("mismatch");
    expect(compareCitation({ title: "Synthetic public metadata fixture", year: 2026 }, result.metadata!)).toBe("matched");
  });

  it("distinguishes not found, unavailable, malformed metadata, and invalid DOI", async () => {
    expect((await lookupCrossrefDoi("10.5555/missing", undefined, vi.fn(async () => mockResponse(404)))).status).toBe("not_found");
    expect((await lookupCrossrefDoi("10.5555/outage", undefined, vi.fn(async () => mockResponse(503)))).status).toBe("unavailable");
    expect((await lookupCrossrefDoi("10.5555/malformed", undefined, vi.fn(async () => mockResponse(200, { message: {} })))).status).toBe("unavailable");
    const fetcher = vi.fn();
    expect((await lookupCrossrefDoi("not a doi", undefined, fetcher)).status).toBe("unavailable");
    expect(fetcher).not.toHaveBeenCalled();
  });
});
