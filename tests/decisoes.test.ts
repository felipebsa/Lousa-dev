/** Cenas das decisões: todo texto tem a sua cena, e nenhum papel atravessa outro em nenhuma das histórias. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parse } from "yaml";
import { corte, pecas, resumo } from "./apoio-papel.ts";
import { cenaTradeOffs } from "../src/i18n/cena-trade-offs.ts";
import { CENAS } from "../src/scripts/aprendizado/decisoes/cenas.ts";

const opcoesDe = (id: string) => (parse(readFileSync(`src/content/aprendizado/trade-offs/${id}/dados.yaml`, "utf8")) as { opcoes: { id: string }[] }).opcoes.map((o) => o.id).sort();

test("cada decisão com cena tem texto para todas as opções dela, nos dois idiomas", () => {
  for (const lang of ["pt", "en"] as const) {
    assert.deepEqual(Object.keys(cenaTradeOffs[lang].cenas).sort(), Object.keys(CENAS).sort());
    for (const [id, c] of Object.entries(cenaTradeOffs[lang].cenas)) assert.deepEqual(Object.keys(c.passos).sort(), opcoesDe(id), `${id} (${lang})`);
  }
});

for (const [id, criar] of Object.entries(CENAS)) for (const opcao of opcoesDe(id))
  test(`papel não atravessa papel: ${id}, ${opcao}`, async () => {
    const ato = await criar(opcao, "pt");
    const achados: string[] = [];
    for (let passo = 0; passo <= ato.fim * 12 + 1; passo++) {
      ato.pose(passo / 12);
      const lista = pecas(ato.grupo);
      for (let i = 0; i < lista.length; i++) for (let j = i + 1; j < lista.length; j++) {
        const c = corte(lista[i]!, lista[j]!);
        if (c > 3) achados.push(`${(passo / 12).toFixed(2)}s ${lista[i]!.nome} × ${lista[j]!.nome} ${Math.round(c)}px`);
      }
    }
    assert.equal(achados.length, 0, resumo(achados));
    assert.ok(ato.marcos[0] < ato.marcos[1] && ato.marcos[1] < ato.marcos[2] && ato.marcos[2] < ato.fim);
  });
