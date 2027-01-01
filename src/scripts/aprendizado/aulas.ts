/** "Ver tudo": filtra por tipo e abre cada faixa. O tipo fica no endereço, para voltar ou mandar o link. */
import { guardarChegada } from "./chegada";

const pagina = document.querySelector<HTMLElement>("[data-aulas]")!;
const form = pagina.querySelector("form")!;
const faixas = [...pagina.querySelectorAll<HTMLElement>("[data-assunto]")].map((el) => ({
  el,
  lista: el.querySelector<HTMLElement>(".recortes")!,
  abrir: el.querySelector<HTMLButtonElement>("[data-abrir]")!,
  itens: [...el.querySelectorAll<HTMLElement>("[data-tipo]")],
}));
const radios = [...form.querySelectorAll<HTMLInputElement>("[name=tipo]")];

/** Em "Tudo", a faixa mostra duas linhas e o botão abre o resto. Com um tipo escolhido, mostra todos dele. */
function recolher({ itens, lista, abrir }: (typeof faixas)[number]) {
  const tudo = pagina.dataset.tipo === "tudo" && !("aberta" in lista.dataset);
  const colunas = tudo ? getComputedStyle(lista).gridTemplateColumns.split(" ").length : 0;
  const cabem = tudo ? colunas * (colunas < 4 ? 3 : 2) : Infinity;
  itens.forEach((item, i) => item.toggleAttribute("data-sobra", i >= cabem));
  abrir.hidden = itens.length <= cabem;
}

function filtrar(tipo: string) {
  const radio = radios.find((r) => r.value === tipo) ?? radios[0]!;
  radio.checked = true;
  pagina.dataset.tipo = radio.value;
  const fila = form.querySelector(".chips")!;
  const chip = radio.parentElement!.getBoundingClientRect();
  fila.scrollLeft += chip.left - (innerWidth - chip.width) / 2; // no celular, a opção escolhida fica no meio da fila
  for (const faixa of faixas) {
    let aqui = 0;
    for (const item of faixa.itens) {
      item.hidden = radio.value !== "tudo" && item.dataset.tipo !== radio.value;
      if (!item.hidden) aqui++;
    }
    faixa.el.hidden = !aqui;
    if (aqui) recolher(faixa);
  }
}
function guardar(tipo: string, ancora = "") {
  const url = new URL(location.href);
  if (tipo === "tudo") url.searchParams.delete("tipo");
  else url.searchParams.set("tipo", tipo);
  url.hash = ancora;
  history.replaceState(history.state, "", url);
}
const irPara = (el: Element) => el.scrollIntoView({ behavior: "instant" });

form.addEventListener("submit", (e) => e.preventDefault());
form.addEventListener("change", () => {
  const tipo = radios.find((r) => r.checked)!.value;
  const preso = form.getBoundingClientRect().top <= 0;
  filtrar(tipo);
  guardar(tipo);
  // Quem filtra no meio da página vê o começo do resultado, não um ponto qualquer dele.
  if (preso) irPara(faixas.find((f) => !f.el.hidden)!.el);
});
pagina.addEventListener("click", (e) => {
  const alvo = e.target as Element;
  const so = alvo.closest<HTMLElement>("[data-so]");
  if (so && !(e.metaKey || e.ctrlKey || e.shiftKey)) {
    e.preventDefault();
    const faixa = so.closest("section")!;
    filtrar(so.dataset.so!);
    guardar(so.dataset.so!, faixa.id);
    return irPara(faixa);
  }
  const abrir = alvo.closest<HTMLButtonElement>("[data-abrir]");
  if (abrir) {
    const faixa = faixas.find((f) => f.abrir === abrir)!;
    const primeiro = faixa.itens.find((i) => i.hasAttribute("data-sobra"));
    faixa.lista.dataset.aberta = "";
    recolher(faixa);
    return primeiro?.querySelector("a")!.focus({ preventScroll: true });
  }
  // O mapa leva à faixa inteira: se o filtro a escondeu, ele volta para "Tudo".
  const mapa = alvo.closest<HTMLAnchorElement>(".mapa-assuntos a");
  if (mapa && document.querySelector<HTMLElement>(mapa.hash)?.hidden) {
    filtrar("tudo");
    guardar("tudo");
  }
});

form.hidden = false;
filtrar(new URL(location.href).searchParams.get("tipo") ?? "tudo");
// Recolher muda a altura da página, então a âncora do endereço é refeita. Na volta, o navegador já sabe onde a pessoa estava.
if (location.hash && (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type !== "back_forward") {
  const alvo = document.getElementById(location.hash.slice(1));
  if (alvo) irPara(alvo);
}
let largura = innerWidth;
addEventListener("resize", () => {
  if (innerWidth === largura) return; // no celular, a barra do navegador só muda a altura
  largura = innerWidth;
  faixas.forEach((f) => f.el.hidden || recolher(f));
});
guardarChegada();
