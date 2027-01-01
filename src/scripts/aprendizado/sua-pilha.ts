/**
 * "Sua pilha", no navegador: três passos e o resultado. Cada passo é um endereço (?passo=2), para o Voltar do navegador funcionar.
 * As respostas ficam só no navegador, por progresso.ts. Quem decide o que perguntar e o que apontar é lib/diagnostico.ts.
 */
import type { uiPilha } from "../../i18n/aprendizado-pilha";
import type { DadosPilha } from "../../lib/aprendizado/dadosPilha";
import { analisar, perguntas, type Nota, type Pergunta } from "../../lib/aprendizado/diagnostico";
import { progresso } from "./progresso";
import { recorte } from "./recorte";

const pagina = document.querySelector<HTMLElement>("[data-sua-pilha]")!;
const q = <E extends HTMLElement>(s: string, de: ParentNode = pagina) => de.querySelector<E>(s)!;
const todos = <E extends HTMLElement>(s: string) => [...pagina.querySelectorAll<E>(s)];
const t = JSON.parse(pagina.dataset.textos!) as (typeof uiPilha)["pt"];
const dados = JSON.parse(q("[data-dados]").textContent!) as DadosPilha;
const por = (texto: string, valores: Record<string, string | number>) => texto.replace(/\{(\w+)\}/g, (_, k: string) => String(valores[k]));

const estado = progresso.suaPilha();
estado.usa = estado.usa.filter((id) => dados.pecas[id]);
if (estado.objetivo && !dados.carreiras[estado.objetivo]) delete estado.objetivo;
const guardar = () => progresso.salvarSuaPilha(estado);
/** O que a pessoa já acertou no quiz da aula não precisa ser perguntado. */
const sabidos = () => new Set(Object.keys(dados.conceitos).filter((c) => progresso.ler(c).ultimaCerta === true));

const caixaPilha = q("[data-pilha]");
const folhas = JSON.parse(caixaPilha.dataset.pilha!) as { id: string; tom: string; pecas: string[] }[];
let pilha: { acender(ids?: string[]): unknown; puxar(i: number): void } | undefined;
function acender() {
  for (const nome of todos("[data-folha]")) nome.toggleAttribute("data-fora", !folhas.find((f) => f.id === nome.dataset.folha)!.pecas.some((p) => estado.usa.includes(p)));
  void pilha?.acender([...estado.usa]);
}

// 1. Objetivo
const objetivos = todos<HTMLButtonElement>("[data-objetivo]");
for (const b of objetivos) b.addEventListener("click", () => { estado.objetivo = b.dataset.objetivo!; guardar(); ir(2); });
const marcarObjetivo = () => { for (const b of objetivos) if (b.dataset.objetivo === estado.objetivo) b.setAttribute("aria-pressed", "true"); else b.removeAttribute("aria-pressed"); };

// 2. O que usa
const form = q<HTMLFormElement>("form");
const caixas = [...form.querySelectorAll<HTMLInputElement>("[name=usa]")];
const doCaminho = q("[data-do-caminho]");
const outras = q<HTMLDetailsElement>("[data-outras]");
function contar() {
  const n = estado.usa.length;
  q("[data-marcadas]").textContent = n === 0 ? t.marcadas.nada : n === 1 ? t.marcadas.uma : por(t.marcadas.varias, { n });
  q<HTMLButtonElement>("[type=submit]", form).disabled = n === 0 && !estado.objetivo;
}
function arrumarPecas() {
  // As peças do objetivo sobem para o primeiro grupo; as outras voltam para o lugar delas, na ordem do painel.
  const lis = new Map(caixas.map((c) => [c.value, c.closest("li")!]));
  for (const g of folhas) q("ul", q(`[data-grupo="${g.id}"]`)).append(...g.pecas.map((id) => lis.get(id)!));
  const ids = new Set((dados.caminhos[estado.objetivo ?? ""] ?? []).flatMap((p) => [...p.itens, ...p.ou]));
  doCaminho.hidden = !ids.size;
  if (ids.size) {
    q("legend", doCaminho).textContent = por(t.doCaminho, { nome: dados.carreiras[estado.objetivo!]!.nome });
    q("ul", doCaminho).append(...[...ids].map((id) => lis.get(id)!));
  }
  for (const g of todos("[data-grupo]")) g.hidden = !g.querySelector("li");
  outras.open = !ids.size || estado.usa.some((id) => !ids.has(id));
  for (const c of caixas) c.checked = estado.usa.includes(c.value);
  contar();
}
form.addEventListener("change", () => {
  estado.usa = caixas.filter((c) => c.checked).map((c) => c.value);
  guardar();
  contar();
  acender();
});
form.addEventListener("submit", (e) => { e.preventDefault(); ir(3); });

// 3. O que explica
let fila: Pergunta[] = [];
let vez = 0;
const cartao = q(".cartao");
const notas = todos<HTMLButtonElement>("[data-nota]");
function perguntar() {
  const { conceito, peca } = fila[vez]!;
  cartao.dataset.vez = String(vez % 2);
  q("[data-conta]").textContent = por(t.pergunta, { n: vez + 1, total: fila.length });
  q<HTMLImageElement>(".sua-peca img").src = dados.pecas[peca]!.imagem;
  q(".sua-peca span").textContent = dados.pecas[peca]!.nome;
  q("#sua-3").textContent = dados.conceitos[conceito]!.titulo;
  for (const b of notas) if (Number(b.dataset.nota) === estado.respostas[conceito]) b.setAttribute("aria-pressed", "true"); else b.removeAttribute("aria-pressed");
  pilha?.puxar(folhas.findIndex((f) => f.pecas.includes(peca)));
}
for (const b of notas)
  b.addEventListener("click", () => {
    estado.respostas[fila[vez]!.conceito] = Number(b.dataset.nota) as Nota;
    guardar();
    if (++vez < fila.length) { perguntar(); q("#sua-3").focus({ preventScroll: true }); }
    else ir(4);
  });
for (const b of todos("[data-voltar]")) b.addEventListener("click", () => {
  if (passo === 3 && vez > 0) { vez--; perguntar(); q("#sua-3").focus({ preventScroll: true }); }
  else ir(passo - 1);
});

// 4. Resultado
const simulados = q<HTMLAnchorElement>("[data-abrir]").href;
function resultado() {
  const alvo = dados.carreiras[estado.objetivo ?? ""];
  const { fracos, faltam, firmes, semAula } = analisar(dados, estado.objetivo ?? "", estado.usa, estado.respostas, sabidos());
  const nomePeca = (id: string) => dados.pecas[id]!.nome;
  const porque = (f: (typeof fracos)[number]) => por(f.nota ? t.maisOuMenos : t.naoSei, { peca: nomePeca(f.peca) });
  const falta = faltam.find((f) => f.conceito);
  const primeiro = fracos[0] ?? falta;
  q("[data-alvo]").textContent = alvo ? `${t.sua}: ${alvo.nome}` : t.sua;
  q("[data-comece]").hidden = !primeiro;
  const abrir = q<HTMLAnchorElement>("[data-abrir]");
  if (primeiro) {
    const aula = dados.conceitos[primeiro.conceito!]!;
    q("#sua-4").textContent = aula.titulo;
    q("[data-porque]").textContent = fracos[0] ? `${porque(fracos[0])}.` : por(t.faltaPorque, { peca: nomePeca(falta!.peca), n: falta!.passo + 1, nome: alvo!.nome });
    abrir.textContent = t.abrir;
    abrir.href = aula.url;
  } else {
    q("#sua-4").textContent = firmes.length ? t.tudoFirme : t.nadaAinda;
    q("[data-porque]").textContent = firmes.length ? t.tudoFirmeTexto : t.nadaAindaTexto;
    abrir.textContent = t.simulado;
    abrir.href = simulados;
  }
  const encher = (secao: string, itens: HTMLElement[]) => {
    q(`[data-${secao}]`).hidden = !itens.length;
    q("ul", q(`[data-${secao}]`)).replaceChildren(...itens);
  };
  encher("fracos", fracos.map((f) => recorte({ url: dados.conceitos[f.conceito]!.url, titulo: dados.conceitos[f.conceito]!.titulo, desenho: dados.pecas[f.peca]!.imagem, pe: porque(f) })));
  encher("faltam", faltam.map((f) => {
    const aula = f.conceito ? dados.conceitos[f.conceito] : undefined;
    return recorte({ url: aula?.url ?? dados.pecas[f.peca]!.href, titulo: nomePeca(f.peca), desenho: dados.pecas[f.peca]!.imagem, texto: aula ? `${t.primeiraAula} ${aula.titulo}` : t.semAula, pe: `${f.passo + 1}. ${alvo!.passos[f.passo]}` });
  }));
  if (alvo) q("#sua-faltam").textContent = por(t.faltam, { nome: alvo.nome });
  encher("firmes", firmes.map((f) => {
    const li = document.createElement("li");
    const link = document.createElement("a");
    link.href = dados.conceitos[f.conceito]!.url;
    link.textContent = dados.conceitos[f.conceito]!.titulo;
    li.append(link);
    return li;
  }));
  q("[data-sem-aula]").textContent = semAula.length ? por(t.semAulaUsa, { lista: new Intl.ListFormat(document.documentElement.lang).format(semAula.map(nomePeca)) }) : "";
}
q("[data-refazer]").addEventListener("click", () => ir(1));
q("[data-zero]").addEventListener("click", () => {
  delete estado.objetivo;
  estado.usa = [];
  estado.respostas = {};
  guardar();
  acender();
  ir(1);
});

// Passos
let passo = 1;
/** Até onde dá para ir com o que já foi respondido. */
function possivel(pedido: number) {
  if (estado.objetivo === undefined) return 1;
  if (!estado.usa.length && !estado.objetivo) return Math.min(pedido, 2);
  if (pedido >= 3) fila = perguntas(dados, estado.objetivo, estado.usa, sabidos());
  if (pedido === 3 && !fila.length) return 4;
  return Math.min(Math.max(pedido, 1), 4);
}
function mostrar(pedido: number, foco = true) {
  passo = possivel(pedido);
  pagina.dataset.passo = String(passo);
  for (const tela of todos("[data-tela]")) tela.hidden = tela.dataset.tela !== String(passo);
  q("[data-resultado]").hidden = passo !== 4;
  pilha?.puxar(-1);
  if (passo === 1) marcarObjetivo();
  if (passo === 2) arrumarPecas();
  if (passo === 3) {
    const falta = fila.findIndex((p) => estado.respostas[p.conceito] === undefined);
    vez = Math.max(0, falta);
    perguntar();
  }
  if (passo === 4) resultado();
  if (!foco) return;
  scrollTo({ top: 0, behavior: "instant" });
  q(`#sua-${passo}`).focus({ preventScroll: true });
}
function endereco() {
  const url = new URL(location.href);
  url.searchParams.set("passo", String(passo));
  return url;
}
function ir(pedido: number) {
  mostrar(pedido);
  history.pushState(null, "", endereco());
}
addEventListener("popstate", () => mostrar(Number(new URLSearchParams(location.search).get("passo")) || 1));

q(".sua-mesa").hidden = false;
// Quem já respondeu volta direto para o resultado.
mostrar(Number(new URLSearchParams(location.search).get("passo")) || (Object.keys(estado.respostas).length ? 4 : 1), false);
history.replaceState(null, "", endereco());
acender();

const montar = () => import("./pilha").then(({ montarPilha }) => montarPilha(caixaPilha, folhas, (id) => {
  if (passo === 2) caixas.find((c) => c.value === id)!.click();
  else if (passo === 4) location.href = dados.pecas[id]!.href;
})).then((p) => {
  pilha = p;
  acender();
  if (passo === 3) perguntar();
}).catch(() => caixaPilha.setAttribute("data-simples", ""));
if ("requestIdleCallback" in window) requestIdleCallback(montar, { timeout: 1200 });
else setTimeout(montar, 200);
