import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_MODEL,
  isValidModel,
  isValidThemePreference,
  modelLabel,
  resolveThemePreference,
} from "../src/lib/models.ts";

test("model validation accepts only the two free Groq models", () => {
  assert.equal(isValidModel("openai/gpt-oss-20b"), true);
  assert.equal(isValidModel("openai/gpt-oss-120b"), true);
  assert.equal(isValidModel("openai/gpt-oss-20b "), false);
  assert.equal(isValidModel("gpt-4"), false);
  assert.equal(isValidModel(""), false);
  assert.equal(isValidModel(undefined), false);
  assert.equal(isValidModel(20), false);
  assert.equal(DEFAULT_MODEL, "openai/gpt-oss-20b");
  assert.equal(modelLabel("openai/gpt-oss-20b"), "20b");
  assert.equal(modelLabel("openai/gpt-oss-120b"), "120b");
});

test("theme preferences are light, dark, or system only", () => {
  assert.equal(isValidThemePreference("light"), true);
  assert.equal(isValidThemePreference("dark"), true);
  assert.equal(isValidThemePreference("system"), true);
  assert.equal(isValidThemePreference("auto"), false);
  assert.equal(isValidThemePreference(""), false);
  assert.equal(isValidThemePreference(null), false);
});

test("system theme follows the device", () => {
  assert.equal(resolveThemePreference("system", true), "dark");
  assert.equal(resolveThemePreference("system", false), "light");
  assert.equal(resolveThemePreference("dark", false), "dark");
  assert.equal(resolveThemePreference("light", true), "light");
});
