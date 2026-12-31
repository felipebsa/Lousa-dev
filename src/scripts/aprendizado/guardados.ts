/** Em Revisar: as microaulas salvas na explicação ao lado e os trechos que ainda não têm explicação. */
import type { Explicacoes } from "../../lib/aprendizado/dadosExplicacoes";
import { progresso } from "./progresso";

const pagina = document.querySelector<HTMLElement>("[data-revisao]")!;
const textos = JSON.parse(pagina.dataset.textos!) as Record<string, string>;
const lateral = pagina.querySelector<HTMLElement>(".revisao-depois-desta")!;
const bloco = lateral.querySelector<HTMLElement>(".guardados")!;

function mostrar({ aulas }: Pick<Explicacoes, "aulas">) {
  const chaves = progresso.guardados().filter((k) => aulas[k]);
  bloco.hidden = !chaves.length;
  lateral.hidden = bloco.hidden && lateral.querySelector<HTMLElement>("[data-proximas]")!.hidden;
  bloco.querySelector("ul")!.replaceChildren(...chaves.map((chave) => {
    const [url, titulo] = aulas[chave]!;
    const link = Object.assign(document.createElement("a"), { href: url, textContent: titulo });
    const tirar = Object.assign(document.createElement("button"), { type: "button", textContent: textos.tirar });
    tirar.setAttribute("aria-label", `${textos.tirar}: ${titulo}`);
    tirar.addEventListener("click", () => {
      progresso.alternarGuardado(chave);
      mostrar({ aulas });
      (bloco.hidden ? document.querySelector<HTMLElement>("#conteudo")! : bloco.querySelector("h2")!).focus({ preventScroll: true });
    });
    const item = document.createElement("li");
    item.append(link, tirar);
    return item;
  }));
}
if (progresso.guardados().length) {
  fetch(pagina.dataset.explicacoes!)
    .then((r) => (r.ok ? (r.json() as Promise<Explicacoes>) : Promise.reject(new Error(String(r.status)))))
    .then(mostrar, () => {}); // sem conexão, a revisão continua sem esta lista
}

const secao = pagina.querySelector<HTMLElement>("[data-trechos]")!;
const recado = secao.querySelector<HTMLElement>("[role=status]")!;
const trechos = progresso.trechos();
secao.hidden = !trechos.length;
secao.querySelector("ul")!.replaceChildren(...trechos.map((t) => {
  const item = document.createElement("li");
  item.append(`“${t.trecho}”`, Object.assign(document.createElement("a"), { href: t.pagina, textContent: t.pagina }));
  return item;
}));
secao.querySelector("[data-copiar-trechos]")!.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(trechos.map((t) => `- “${t.trecho}” (${t.pagina})`).join("\n"));
    recado.textContent = textos.trechosCopiada!;
  } catch {
    recado.textContent = textos.trechosNaoCopiou!;
  }
});
secao.querySelector("[data-limpar-trechos]")!.addEventListener("click", () => {
  progresso.limparTrechos();
  secao.hidden = true;
  document.querySelector<HTMLElement>("#conteudo")!.focus({ preventScroll: true });
});
