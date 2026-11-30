import type { Memory } from "./types.ts";

const STOPWORDS = new Set([
  "a", "an", "the", "is", "are", "was", "were", "am", "be", "been", "being",
  "i", "me", "my", "we", "our", "you", "your", "he", "she", "it", "its", "they", "their",
  "this", "that", "these", "those", "there", "here",
  "and", "or", "but", "if", "then", "so", "of", "to", "in", "on", "at", "for", "with",
  "by", "from", "as", "do", "does", "did", "can", "could", "will", "would", "should",
  "what", "when", "where", "which", "who", "whom", "how", "why",
  "about", "tell", "please", "just", "like", "know", "think", "want", "need", "get", "got",
]);

/**
 * Small concept map for the questions people actually ask their assistant.
 * "Where am I from?" shares no content word with "I am from Gooty", and
 * "Where do I work?" shares none with "My internship is at Whispry", so
 * plain word overlap recalls nothing for exactly the questions memory is
 * for. Each entry maps a question word to the words facts about that
 * topic tend to use. Deliberately small and visible; embeddings are a v2
 * idea, not a silent dependency.
 */
const CONCEPTS: Record<string, string[]> = {
  where: ["from", "live", "lives", "born", "hometown", "based", "city", "place"],
  from: ["from", "live", "lives", "born", "hometown", "based", "city", "place"],
  live: ["live", "lives", "from", "based", "city", "place"],
  work: ["work", "job", "intern", "internship", "company", "role", "employer"],
  job: ["work", "job", "intern", "internship", "company", "role", "employer"],
  study: ["study", "studies", "student", "college", "university", "degree", "course"],
  name: ["name", "called"],
};

/** Lowercase word tokens, stopwords removed. Pure, so it is easy to test. */
export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
}

interface ScoredMemory {
  memory: Memory;
  score: number;
}

/**
 * Pick the memories most relevant to a message.
 * Score is the count of shared content words between the message and the
 * fact, plus concept expansions for questions about the user. A fact needs
 * at least one shared word to be recalled. Ties break towards the most
 * recently saved fact. No embeddings, no network, and the result is fully
 * deterministic for a given store.
 */
export function recallMemories(memories: Memory[], message: string, limit = 5): Memory[] {
  const queryTokens = new Set(tokenize(message));
  const words = message.toLowerCase().split(/[^a-z0-9]+/);
  if (words.some((word) => word === "i" || word === "my" || word === "mine")) {
    for (const word of words) {
      if (!Object.hasOwn(CONCEPTS, word)) continue;
      for (const expanded of CONCEPTS[word]) queryTokens.add(expanded);
    }
  }
  if (queryTokens.size === 0) return [];
  const scored: ScoredMemory[] = [];
  for (const memory of memories) {
    // Facts keep every word, stopwords included: concept words like "from"
    // are stopwords, but they are exactly what marks a fact as being about
    // where someone is from. The query side is stopword-filtered, so a
    // common word alone can never trigger a recall.
    const factTokens = new Set(
      memory.fact.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length > 1),
    );
    let score = 0;
    for (const token of queryTokens) {
      if (factTokens.has(token)) score += 1;
    }
    if (score > 0) scored.push({ memory, score });
  }
  scored.sort((a, b) => b.score - a.score || b.memory.createdAt - a.memory.createdAt);
  return scored.slice(0, limit).map((s) => s.memory);
}
