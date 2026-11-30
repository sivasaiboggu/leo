import test from "node:test";
import assert from "node:assert/strict";
import {
  formatSearchResults,
  getCurrentDateTime,
  parseDuckDuckGoHtml,
  parseToolArguments,
} from "../src/lib/tools.ts";

const SAMPLE_HTML = `
<html><body>
<div class="result">
  <a rel="nofollow" class="result__a" href="//duckduckgo.com/l/?uddg=https%3A%2F%2Fexample.com%2Fgroq&amp;rut=abc">Groq docs</a>
  <a class="result__snippet" href="https://example.com/groq">Groq runs open models fast.</a>
</div>
<div class="result">
  <a rel="nofollow" class="result__a" href="https://example.com/news">AI news today</a>
  <a class="result__snippet" href="https://example.com/news">The latest in AI.</a>
</div>
<div class="result">
  <a rel="nofollow" class="result__a" href="/not-a-real-link">No scheme link</a>
  <a class="result__snippet" href="/not-a-real-link">Skipped, no http URL.</a>
</div>
</body></html>
`;

test("parseDuckDuckGoHtml extracts titles, unwraps redirect links, and skips bad URLs", () => {
  const results = parseDuckDuckGoHtml(SAMPLE_HTML, 5);
  assert.equal(results.length, 2);
  assert.equal(results[0].title, "Groq docs");
  assert.equal(results[0].url, "https://example.com/groq");
  assert.equal(results[0].snippet, "Groq runs open models fast.");
  assert.equal(results[1].title, "AI news today");
  assert.equal(results[1].url, "https://example.com/news");
});

test("parseDuckDuckGoHtml respects the limit", () => {
  assert.equal(parseDuckDuckGoHtml(SAMPLE_HTML, 1).length, 1);
  assert.deepEqual(parseDuckDuckGoHtml("", 5), []);
});

test("parseToolArguments accepts objects and rejects bad JSON", () => {
  assert.deepEqual(parseToolArguments('{"query": "news"}'), { query: "news" });
  assert.equal(parseToolArguments("not json"), null);
  assert.equal(parseToolArguments("[1, 2]"), null);
  assert.equal(parseToolArguments(""), null);
});

test("formatSearchResults numbers results and handles empty results", () => {
  assert.equal(formatSearchResults([]), "No web results found for that query.");
  const formatted = formatSearchResults([
    { title: "Groq docs", url: "https://example.com/groq", snippet: "Fast." },
  ]);
  assert.match(formatted, /^1\. Groq docs/);
  assert.match(formatted, /https:\/\/example\.com\/groq/);
});

test("getCurrentDateTime states the date and time in plain words", () => {
  const text = getCurrentDateTime(new Date("2026-11-29T14:00:00+05:30"));
  assert.match(text, /^Today is \w+, 29 November 2026\. The time is \d{2}:\d{2}/);
});

test("a missing snippet does not shift the snippets of later results", () => {
  const html = SAMPLE_HTML.replace(/<a class="result__snippet"[^>]*>Groq runs open models fast\.<\/a>/, "");
  assert.deepEqual(parseDuckDuckGoHtml(html).map((result) => result.snippet), ["", "The latest in AI."]);
});
