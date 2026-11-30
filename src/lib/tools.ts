/** Tools Leo can actually call. No fake tools, no dead buttons: every tool
 * listed here is defined for the model and executed for real in the chat
 * route. The pure helpers (argument parsing, result formatting) are kept
 * separate so the unit tests can cover them without any network. */

export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

export interface ToolDefinition {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}

export const GROQ_TOOLS: ToolDefinition[] = [
  {
    type: "function",
    function: {
      name: "search_web",
      description:
        "Search the web for current information. Use it when the question needs something recent, live, or outside what you already know: news, prices, release dates, live status, or any fact that may have changed.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "The search query, in plain words." },
          count: { type: "integer", description: "How many results to return, 1 to 8. Default 5." },
        },
        required: ["query"],
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_current_datetime",
      description: "Get the current date and time. Use it when the user asks what day or time it is, or when recency matters for the answer.",
      parameters: { type: "object", properties: {}, additionalProperties: false },
    },
  },
];

const DDG_URL = "https://html.duckduckgo.com/html/";
const USER_AGENT = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";

function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#x2F;/g, "/")
    .replace(/&nbsp;/g, " ");
}

function stripTags(text: string): string {
  return decodeEntities(text.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
}

function unwrapDuckDuckGoLink(href: string): string {
  const match = href.match(/[?&]uddg=([^&]+)/);
  if (match) {
    try {
      return decodeURIComponent(match[1]);
    } catch {
      return href;
    }
  }
  if (href.startsWith("//")) return "https:" + href;
  return href;
}

/** Parse DuckDuckGo's HTML results page into structured results. Pure. */
export function parseDuckDuckGoHtml(html: string, limit = 5): SearchResult[] {
  const results: SearchResult[] = [];
  const resultBoundary = /<div\b[^>]*class="(?:[^"]*\s)?(?:web-result|result)(?=\s|")[^"]*"/i;
  const linkPattern = /<a\b(?=[^>]*\bclass="result__a")(?=[^>]*\bhref="([^"]+)")[^>]*>([\s\S]*?)<\/a>/i;
  const snippetPattern = /<a\b[^>]*\bclass="result__snippet"[^>]*>([\s\S]*?)<\/a>/i;
  for (const block of html.split(resultBoundary).slice(1)) {
    if (results.length >= limit) break;
    const link = block.match(linkPattern);
    if (!link) continue;
    const url = unwrapDuckDuckGoLink(link[1]);
    if (!/^https?:\/\//i.test(url)) continue;
    const snippet = block.match(snippetPattern);
    results.push({ title: stripTags(link[2]), url, snippet: snippet ? stripTags(snippet[1]) : "" });
  }
  return results;
}

/** Run a real web search through DuckDuckGo's HTML endpoint. No API key. */
export async function searchWeb(query: string, count = 5, signal?: AbortSignal): Promise<SearchResult[]> {
  const safeCount = Math.min(Math.max(count || 5, 1), 8);
  const timeout = AbortSignal.timeout(15000);
  const res = await fetch(`${DDG_URL}?q=${encodeURIComponent(query)}`, {
    headers: { "User-Agent": USER_AGENT, Accept: "text/html" },
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  if (!res.ok) throw new Error(`Web search failed with status ${res.status}`);
  const html = await res.text();
  return parseDuckDuckGoHtml(html, safeCount);
}

/** The current date and time, in plain words. */
export function getCurrentDateTime(now = new Date()): string {
  const date = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(now);
  const time = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(now);
  return `Today is ${date}. The time is ${time}.`;
}

/** Parse a tool call's JSON arguments. Returns null on bad JSON. */
export function parseToolArguments(raw: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

/** Format search results as a short block the model can quote from. */
export function formatSearchResults(results: SearchResult[]): string {
  if (results.length === 0) return "No web results found for that query.";
  return results
    .map((r, i) => `${i + 1}. ${r.title}\n   ${r.url}\n   ${r.snippet}`)
    .join("\n");
}
