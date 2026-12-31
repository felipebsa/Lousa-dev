/** Papel não atravessa papel: percorre as poses de cada cena e procura cruzamento onde as duas peças são opacas. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { DoubleSide, Mesh, MeshLambertMaterial, PlaneGeometry } from "three";
import * as cenas from "../src/scripts/aprendizado/papel/cenas.ts";
import { corte, pecas, resumo } from "./apoio-papel.ts";

/** A terra e a raiz passam logo atrás de cada cena. */
function chao() {
  const m = new Mesh(new PlaneGeometry(3000, 3000), new MeshLambertMaterial({ side: DoubleSide }));
  m.position.z = -5;
  return m;
}

const POSES = 12;
async function percorrer(nome: "livro" | "calendario" | "codigo" | "abas" | "casa", segundos: number, mao?: (t: number, abrir: (sim: boolean) => void) => void) {
  const cena = await cenas[nome]();
  const fundo = chao();
  const achados: string[] = [];
  for (let passo = 1; passo <= segundos * POSES; passo++) {
    const t = passo / POSES;
    if ("abrir" in cena) mao?.(t, (cena as Awaited<ReturnType<typeof cenas.livro>>).abrir);
    cena.pose(t, passo);
    // O livro nasce deitado no ar, fora da terra: o chão só conta com ele de pé.
    if (nome !== "livro" || t > 1.5) cena.grupo.add(fundo);
    const lista = pecas(cena.grupo);
    for (let i = 0; i < lista.length; i++) for (let j = i + 1; j < lista.length; j++) {
      const c = corte(lista[i], lista[j]);
      if (c > 3) achados.push(`${t.toFixed(2)}s ${lista[i].nome} × ${lista[j].nome} ${Math.round(c)}px`);
    }
  }
  return achados;
}
for (const nome of ["calendario", "codigo", "abas", "casa", "livro"] as const)
  test(`papel não atravessa papel: ${nome}`, async () => {
    const achados = await percorrer(nome, 12);
    assert.equal(achados.length, 0, resumo(achados));
  });

test("papel não atravessa papel: livro abrindo e fechando com o ponteiro", async () => {
  // Abre e fecha em momentos diferentes, inclusive no meio da chegada do bilhete.
  for (const [abre, fecha] of [[0.2, 2.6], [2.4, 3], [2.8, 6], [5, 5.3], [6, 9]]) {
    const achados = await percorrer("livro", 11, (t, abrir) => abrir(t >= abre && t < fecha));
    assert.equal(achados.length, 0, `ponteiro de ${abre}s a ${fecha}s\n${resumo(achados)}`);
  }
});
