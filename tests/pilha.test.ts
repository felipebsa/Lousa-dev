/** A pilha de stacks: nenhuma folha ou peça atravessa outra ao montar, ao trocar de carreira e ao puxar uma folha. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parse } from "yaml";
import { corte, pecas, resumo } from "./apoio-papel.ts";
import { criarPilha } from "../src/scripts/aprendizado/pilha-cena.ts";

const ler = (nome: string) => parse(readFileSync(`src/content/aprendizado/${nome}.yaml`, "utf8"));
const tecnologias = Object.entries(ler("tecnologias") as Record<string, { grupo: string; ordem: number }>).sort((a, b) => a[1].ordem - b[1].ordem);
const caminhos = ler("caminhos-stack") as Record<string, { passos: { itens: string[] }[] }>;
const usadas = Object.values(caminhos).flatMap((c) => c.passos.flatMap((p) => p.itens));
const conhecidas = new Set(tecnologias.map(([id]) => id));
const camadas = [
  { id: "linguagens", tom: "#fff", pecas: ["python", ...new Set(usadas.filter((id) => !conhecidas.has(id)))] },
  ...[...new Set(tecnologias.map(([, x]) => x.grupo))].map((g) => ({ id: g, tom: "#fff", pecas: tecnologias.filter(([, x]) => x.grupo === g).map(([id]) => id) })),
];

async function percorrer(roteiro: (pilha: Awaited<ReturnType<typeof criarPilha>>, passo: number) => unknown, poses: number) {
  const pilha = await criarPilha(camadas);
  await pilha.acender();
  const achados: string[] = [];
  for (let passo = 0; passo < poses; passo++) {
    await roteiro(pilha, passo);
    if (!pilha.posar(false)) continue;
    const lista = pecas(pilha.mesa);
    for (let i = 0; i < lista.length; i++) for (let j = i + 1; j < lista.length; j++) {
      const c = corte(lista[i], lista[j]);
      if (c > 3) achados.push(`${passo} ${lista[i].nome} × ${lista[j].nome} ${Math.round(c)}px`);
    }
  }
  return achados;
}

test("papel não atravessa papel: a pilha monta e se abre", async () => {
  const achados = await percorrer(() => {}, 60);
  assert.equal(achados.length, 0, resumo(achados));
});

test("papel não atravessa papel: troca de carreira, inclusive no meio do movimento", async () => {
  const listas = Object.values(caminhos).map((c) => c.passos.flatMap((p) => p.itens));
  const achados = await percorrer((pilha, passo) => {
    // Uma troca completa e, na seguinte, só quatro poses antes de mudar de ideia.
    const vez = Math.floor((passo - 50) / 22) * 2 + ((passo - 50) % 22 >= 4 ? 1 : 0);
    if (passo >= 50 && [0, 4].includes((passo - 50) % 22)) return pilha.acender(listas[vez % listas.length]);
  }, 50 + 22 * listas.length);
  assert.equal(achados.length, 0, resumo(achados));
});

test("papel não atravessa papel: puxar uma folha depois da outra", async () => {
  const achados = await percorrer((pilha, passo) => { if (passo >= 45) pilha.puxar(Math.floor((passo - 45) / 5) % camadas.length); }, 45 + 5 * camadas.length);
  assert.equal(achados.length, 0, resumo(achados));
});

test("papel não atravessa papel: marcar peça por peça, em Sua pilha, e desmarcar tudo", async () => {
  const ordem = Object.values(caminhos).flatMap((c) => c.passos.flatMap((p) => p.itens)).filter((id, i, l) => l.indexOf(id) === i).slice(0, 20);
  const achados = await percorrer((pilha, passo) => {
    if (passo === 0) return pilha.acender([]);
    if (passo >= 40 && (passo - 40) % 3 === 0 && (passo - 40) / 3 < ordem.length) return pilha.acender(ordem.slice(0, (passo - 40) / 3 + 1));
    if (passo === 120) return pilha.acender([]);
  }, 150);
  assert.equal(achados.length, 0, resumo(achados));
});
