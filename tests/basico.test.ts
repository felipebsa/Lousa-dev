import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("tokens.css acompanha design/tokens.json", () => {
  const tokens = JSON.parse(readFileSync("design/tokens.json", "utf8"));
  const css = readFileSync("src/styles/tokens.css", "utf8");
  for (const [nome, valor] of Object.entries(tokens.light)) {
    assert.match(css, new RegExp(`--${nome}:\\s*${valor};`, "i"), `--${nome} deveria ser ${valor}`);
  }
});
