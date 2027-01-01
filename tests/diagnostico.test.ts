import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { parse } from "yaml";
import { analisar, faltaNoPasso, MAXIMO, perguntas, validarDiagnostico, type Mapa, type Passo } from "../src/lib/aprendizado/diagnostico.ts";

const base = "src/content/aprendizado";
const ler = (nome: string) => parse(readFileSync(`${base}/${nome}.yaml`, "utf8"));
const linguagens = readdirSync(`${base}/linguagens`).filter((f) => f.endsWith(".yaml")).map((f) => f.replace(".yaml", ""));
const ids = [...linguagens.map((id) => ({ id, linguagem: true })), ...Object.keys(ler("tecnologias")).map((id) => ({ id, linguagem: false }))];
const bruto = ler("diagnostico") as Record<string, { estudar?: string[]; serve?: string[] }>;
const caminhos = Object.fromEntries(Object.entries(ler("caminhos-stack") as Record<string, { passos: { itens: string[]; ou?: string[] }[] }>).map(([id, c]) => [id, c.passos.map((p) => ({ itens: p.itens, ou: p.ou ?? [] }))]));
const mapa: Mapa = { pecas: Object.fromEntries(ids.map(({ id, linguagem }) => [id, { linguagem, estudar: bruto[id]?.estudar ?? [], serve: bruto[id]?.serve ?? [] }])), caminhos };
const faltas = (objetivo: string, usa: string[]) => analisar(mapa, objetivo, usa, {}).faltam.map((f) => f.peca);

test("o arquivo só cita peça e conceito que existem", () => {
  const itens = Object.entries(bruto).map(([id, d]) => ({ id, estudar: d.estudar ?? [], serve: d.serve ?? [] }));
  const conceitos = readdirSync(`${base}/conceitos`);
  assert.deepEqual(validarDiagnostico(itens, ids, conceitos, caminhos), []);
  assert.match(validarDiagnostico([{ id: "x", estudar: ["y"], serve: [] }], ids, conceitos, {}).join("\n"), /"x" não existe[\s\S]*"y" não existe/);
  assert.match(validarDiagnostico([], ids, conceitos, { a: [{ itens: ["react"], ou: ["vue"] }] })[0]!, /"vue" troca com qual/);
});

test("pergunta uma vez por peça antes de repetir, sem conceito dobrado e sem passar do máximo", () => {
  const p = perguntas(mapa, "back-end", ["docker", "python", "sql"]);
  assert.deepEqual(p.slice(0, 3).map((x) => x.peca), ["python", "sql", "docker"]);
  const todas = perguntas(mapa, "", ids.map((i) => i.id));
  assert.equal(todas.length, MAXIMO);
  assert.equal(new Set(todas.map((x) => x.conceito)).size, MAXIMO);
  assert.equal(perguntas(mapa, "", ["terraform"]).length, 0);
});

test("o que já foi acertado no site não é perguntado de novo", () => {
  const primeira = perguntas(mapa, "", ["sql"])[0]!.conceito;
  assert.ok(!perguntas(mapa, "", ["sql"], new Set([primeira])).some((p) => p.conceito === primeira));
});

test("quem usa outra peça com o mesmo papel não recebe a sugerida como falta", () => {
  assert.deepEqual(faltas("back-end", ["java", "spring", "sql", "mysql", "git", "pytest", "linux", "docker", "azure"]), []);
  // Java não está entre as trocas do passo, mas veio com o Spring.
  assert.deepEqual(faltaNoPasso(mapa, caminhos["full-stack"]![2]!, ["java", "spring"]), []);
  assert.deepEqual(faltas("front-end", ["html", "css", "javascript", "vue", "astro", "git"]), ["typescript", "tailwind", "vitest", "playwright"]);
  assert.deepEqual(faltaNoPasso(mapa, caminhos["mobile"]![0]! as Passo, ["python"]), ["kotlin"]);
});

test("o resultado põe o que a pessoa não sabe antes do mais ou menos e não repete aula", () => {
  const usa = ["python", "sql", "jupyter"];
  const p = perguntas(mapa, "back-end", usa);
  const r = analisar(mapa, "back-end", usa, { [p[0]!.conceito]: 1, [p[1]!.conceito]: 0, [p[2]!.conceito]: 2 });
  assert.deepEqual(r.fracos.map((f) => f.nota), [0, 1]);
  assert.deepEqual(r.firmes.map((f) => f.conceito), [p[2]!.conceito]);
  assert.deepEqual(r.semAula, ["jupyter"]);
  const citados = [...r.fracos, ...r.firmes, ...r.faltam].flatMap((x) => x.conceito ?? []);
  assert.equal(new Set(citados).size, citados.length);
  const depois = analisar(mapa, "back-end", usa, { [p[1]!.conceito]: 0 }, new Set([p[1]!.conceito]));
  assert.deepEqual([depois.fracos.length, depois.firmes.length], [0, 1]);
  assert.ok(r.faltam.some((f) => f.peca === "postgresql" && f.passo === 1));
});

test("sem objetivo, não há falta a apontar", () => assert.deepEqual(analisar(mapa, "", ["python"], {}).faltam, []));
