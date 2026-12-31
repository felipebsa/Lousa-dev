/** Painel de stacks: acende o caminho de uma carreira e abre a ficha quando o endereço traz #ferramenta. */
const painel = document.querySelector<HTMLElement>("[data-stacks]")!;
const mapa = JSON.parse(painel.dataset.stacks!) as Record<string, [itens: string[], ou: string[]][]>;
const escolha = painel.querySelector<HTMLElement>(".stacks-escolha")!;
const botoes = [...escolha.querySelectorAll<HTMLButtonElement>("[data-carreira]")];
const pecas = [...painel.querySelectorAll<HTMLElement>("[data-peca]")];
const caminhos = [...painel.querySelectorAll<HTMLElement>("[data-caminho]")];

const caixaPilha = painel.querySelector<HTMLElement>("[data-pilha]")!;
const folhas = JSON.parse(caixaPilha.dataset.pilha!) as { id: string; tom: string; pecas: string[] }[];
let pilha: { acender: (pecas: string[] | undefined) => void } | undefined;

function acender(carreira: string) {
  const passos = mapa[carreira];
  painel.toggleAttribute("data-aceso", Boolean(passos));
  for (const b of botoes) b.setAttribute("aria-pressed", String(b.dataset.carreira === (passos ? carreira : "")));
  for (const c of caminhos) c.hidden = c.dataset.caminho !== carreira;
  for (const p of pecas) {
    const passo = passos?.findIndex(([itens]) => itens.includes(p.dataset.peca!)) ?? -1;
    const troca = passos?.some(([, ou]) => ou.includes(p.dataset.peca!)) ?? false;
    p.dataset.papel = passo >= 0 ? "passo" : troca ? "troca" : "";
    if (passo >= 0) p.dataset.passo = String(passo + 1);
    else delete p.dataset.passo;
  }
  const doCaminho = passos?.flatMap(([itens]) => itens);
  for (const l of caixaPilha.querySelectorAll<HTMLElement>("[data-folha]")) {
    const folha = folhas.find((f) => f.id === l.dataset.folha)!;
    l.toggleAttribute("data-fora", Boolean(doCaminho) && !folha.pecas.some((p) => doCaminho!.includes(p)));
  }
  pilha?.acender(doCaminho);
}

// Com JavaScript, os caminhos saem do fim da página e aparecem junto da escolha.
painel.querySelector(".stacks-topo")!.after(painel.querySelector(".stacks-caminhos")!);
escolha.hidden = false;
escolha.addEventListener("click", (e) => {
  const botao = (e.target as Element).closest<HTMLButtonElement>("[data-carreira]");
  if (!botao) return;
  const carreira = botao.dataset.carreira!;
  acender(carreira);
  const url = new URL(location.href);
  if (carreira) url.searchParams.set("caminho", carreira);
  else url.searchParams.delete("caminho");
  url.hash = "";
  history.replaceState(null, "", url);
});
acender(new URLSearchParams(location.search).get("caminho") ?? "");

function abrirFicha() {
  const id = location.hash.slice(1);
  if (id) document.getElementById(`ficha-${id}`)?.showPopover?.();
}
addEventListener("hashchange", abrirFicha);
abrirFicha();

// A pilha de papel vem depois de a página responder. Sem WebGL, ficam os nomes das camadas, que já levam a cada uma.
const montar = () => import("./pilha").then(({ montarPilha }) => montarPilha(caixaPilha, folhas, (id) => {
  painel.querySelector<HTMLElement>(`[data-peca="${id}"] :is(a, button)`)?.click();
})).then((p) => {
  pilha = p;
  acender(new URLSearchParams(location.search).get("caminho") ?? "");
}).catch(() => caixaPilha.setAttribute("data-simples", ""));
if ("requestIdleCallback" in window) requestIdleCallback(montar, { timeout: 1200 });
else setTimeout(montar, 200);
