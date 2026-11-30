/** Model choice and theme preference: the two settings that need validation. */

export const GROQ_MODELS = ["openai/gpt-oss-20b", "openai/gpt-oss-120b"] as const;
export type ModelId = (typeof GROQ_MODELS)[number];

export const DEFAULT_MODEL: ModelId = "openai/gpt-oss-20b";

export function isValidModel(value: unknown): value is ModelId {
  return typeof value === "string" && (GROQ_MODELS as readonly string[]).includes(value);
}

/** Short label for the UI, e.g. "20b". */
export function modelLabel(model: ModelId): string {
  return model === "openai/gpt-oss-120b" ? "120b" : "20b";
}

export const THEME_PREFERENCES = ["light", "dark", "system"] as const;
export type ThemePreference = (typeof THEME_PREFERENCES)[number];

export function isValidThemePreference(value: unknown): value is ThemePreference {
  return typeof value === "string" && (THEME_PREFERENCES as readonly string[]).includes(value);
}

/** Resolve a stored preference to the theme actually on screen. */
export function resolveThemePreference(pref: ThemePreference, prefersDark: boolean): "light" | "dark" {
  if (pref === "system") return prefersDark ? "dark" : "light";
  return pref;
}
