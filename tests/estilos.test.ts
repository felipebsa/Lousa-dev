import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

const pasta = "src/styles/aprendizado";

// Dentro de um seletor, o navegador ignora o @keyframes e o desenho fica parado, sem erro nenhum.
test("nenhum @keyframes fica dentro de um seletor", () => {
  const arquivos = readdirSync(pasta, { recursive: true, encoding: "utf8" }).filter((a) => a.endsWith(".css"));
  const presos: string[] = [];
  for (const arquivo of arquivos) {
    const css = readFileSync(`${pasta}/${arquivo}`, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const pais: string[] = [];
    for (const [, antes, sinal] of css.matchAll(/([^{};]*)([{};])/g)) {
      const regra = antes.trim();
      if (sinal === "{") {
        if (regra.startsWith("@keyframes") && pais.some((p) => !p.startsWith("@"))) presos.push(`${arquivo}: ${regra}`);
        pais.push(regra);
      } else if (sinal === "}") pais.pop();
    }
  }
  assert.deepEqual(presos, []);
});
