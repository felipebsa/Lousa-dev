/** A tela de revisão. A ordem e os intervalos estão em revisao.ts; o que fica guardado, em progresso.ts. */
import { contarExerciciosFeitos } from "./pratica";
import { progresso } from "./progresso";
import { montarFila, proximaData } from "./revisao";
import type { PerguntaRevisao } from "../../lib/aprendizado/dadosRevisao";

const pagina = document.querySelector<HTMLElement>("[data-revisao]")!;
const textos = JSON.parse(pagina.dataset.textos!) as Record<string, string>;
const estado = pagina.querySelector<HTMLElement>(".revisao-estado")!;
const palco = pagina.querySelector<HTMLElement>(".revisao-palco")!;
const depois = pagina.querySelector<HTMLElement>(".revisao-depois-desta")!;
const preencher = (m: string, v: Record<string, string | number>) => m.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k]));

function el<K extends keyof HTMLElementTagNameMap>(tag: K, classe = "", ...filhos: (Node | string)[]) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  e.append(...filhos);
  return e;
}
function botao(texto: string, aoTocar: () => void, classe = "botao") {
  const b = el("button", classe, texto);
  b.type = "button";
  b.addEventListener("click", aoTocar);
  return b;
}

function link(texto: string, href: string, classe = "") {
  const a = el("a", classe, texto);
  a.href = href;
  return a;
}
const escolherDecisao = () => link(textos.escolher!, pagina.dataset.decisoes!, "botao botao-forte");

/** As próximas da fila, ao lado do cartão. */
function mostrarDepois(fila: PerguntaRevisao[], atual = "") {
  const proximas = [...new Set(fila.map((p) => p.titulo))].filter((titulo) => titulo !== atual);
  const bloco = depois.querySelector<HTMLElement>("[data-proximas]")!;
  bloco.hidden = !proximas.length;
  bloco.querySelector("ul")!.replaceChildren(...proximas.slice(0, 3).map((titulo) => el("li", "", titulo)));
  depois.hidden = bloco.hidden && !progresso.guardados().length;
}

/** Conceitos que a pessoa marcou como estudados ou cujo quiz respondeu. */
const vistos = () => new Set(Object.entries(progresso.todos()).filter(([, r]) => r.estudado || r.acertos || r.erros).map(([id]) => id));

/** Conceitos salvos para depois na explicação ao lado: as perguntas deles entram na fila. */
const guardados = () => new Set(progresso.guardados().filter((k) => k.startsWith("conceito:")).map((k) => k.slice(9)));

function rodada(todas: PerguntaRevisao[]) {
  const fila = montarFila(todas, progresso.agenda(), vistos(), Date.now(), 10, guardados());
  if (!fila.length) return fim(todas, 0, 0, new Map());
  const total = fila.length;
  const repetidas = new Set<string>();
  const erradas = new Map<string, PerguntaRevisao>();
  let acertos = 0;
  let i = 0;

  function mostrar() {
    const p = fila[i]!;
    pagina.querySelector<HTMLElement>(".cartao")!.dataset.vez = String(i % 2);
    const primeira = !repetidas.has(p.chave);
    estado.textContent = preencher(textos.pergunta!, { i: i + 1, n: fila.length });

    const grupo = el("fieldset");
    const legenda = el("legend", "", p.pergunta);
    legenda.tabIndex = -1;
    const opcoes = el("div");
    p.alternativas.forEach((a, j) => {
      const radio = el("input");
      radio.type = "radio";
      radio.name = "alternativa";
      radio.value = String(j);
      opcoes.append(el("label", "", radio, el("span", "", a.texto)));
    });
    const retorno = el("p", "retorno");
    retorno.setAttribute("role", "status");
    const explicacao = el("div", "revisao-depois");

    const conferir = botao(textos.conferir!, () => {
      const marcada = grupo.querySelector<HTMLInputElement>("input:checked");
      if (!marcada) {
        retorno.textContent = textos.escolha!;
        return;
      }
      const a = p.alternativas[Number(marcada.value)]!;
      const certo = a.correta;
      conferir.hidden = true;
      grupo.querySelectorAll("input").forEach((r) => (r.disabled = true));
      retorno.dataset.certo = String(certo);
      retorno.replaceChildren(el("b", "", certo ? textos.certo! : textos.errado!), a.explica);

      if (primeira) {
        progresso.responder(p.conceito, certo);
        progresso.revisar(p.chave, certo);
        if (certo) acertos++;
        else {
          erradas.set(p.conceito, p);
          repetidas.add(p.chave);
          fila.push(p); // volta no fim da rodada
          explicacao.append(el("p", "revisao-nota", textos.denovo!));
        }
      }
      const conceito = link(textos.abrirConceito!, p.url);
      conceito.target = "_blank";
      const resposta = el("div", "resposta", el("b", "", textos.resposta!), el("p", "", p.resposta));
      const seguir = botao(
        i + 1 < fila.length ? textos.proxima! : textos.verResultado!,
        () => {
          i++;
          if (i < fila.length) mostrar();
          else fim(todas, acertos, total, erradas);
        },
        "botao botao-forte",
      );
      explicacao.append(resposta, el("p", "", conceito), seguir);
      seguir.focus({ preventScroll: true });
    });

    grupo.append(legenda, opcoes, conferir, retorno, explicacao);
    const assunto = el("p", "revisao-assunto", p.titulo);
    const cartao = el("div", "quiz", assunto, grupo);
    cartao.dataset.explicaConceitos = p.conceito;
    palco.replaceChildren(cartao);
    mostrarDepois(fila.slice(i + 1), p.titulo);
    if (i > 0) legenda.focus();
  }
  mostrar();
}

function fim(todas: PerguntaRevisao[], acertos: number, total: number, erradas: Map<string, PerguntaRevisao>) {
  const agora = Date.now();
  const resta = montarFila(todas, progresso.agenda(), vistos(), agora, 10, guardados()).length;
  const bloco = el("div", "revisao-fim");
  const titulo = el("h2", "", total ? preencher(textos.resultado!, { a: acertos, n: total }) : todas.length ? textos.emDia! : textos.nada!);
  titulo.tabIndex = -1;
  bloco.append(titulo);
  if (erradas.size) {
    const lista = el("ul");
    for (const p of erradas.values()) {
      lista.append(el("li", "", link(p.titulo, p.url), el("span", "", p.resposta)));
    }
    bloco.append(el("h3", "", textos.rever!), lista);
  }
  const proxima = proximaData(todas, progresso.agenda(), agora);
  if (resta) bloco.append(botao(textos.mais!, () => rodada(todas), "botao botao-forte"));
  else if (proxima) {
    const data = new Intl.DateTimeFormat(pagina.dataset.lang, { day: "numeric", month: "long" }).format(proxima);
    bloco.append(el("p", "", preencher(textos.volta!, { data })));
  }
  if (!resta) bloco.append(escolherDecisao());
  estado.textContent = "";
  mostrarDepois([]);
  palco.replaceChildren(bloco);
  if (total) titulo.focus();
}

/** Quem ainda não estudou nada não tem o que revisar: o caminho é escolher uma decisão. */
function vazio(todas: PerguntaRevisao[]) {
  estado.textContent = "";
  mostrarDepois([]);
  palco.replaceChildren(
    el("div", "revisao-fim", el("h2", "", textos.nadaTitulo!), el("p", "", textos.nadaTexto!), escolherDecisao(), botao(textos.variadas!, () => rodada(todas), "revisao-variadas")),
  );
}

contarExerciciosFeitos();
estado.textContent = textos.carregando!;
fetch(pagina.dataset.dados!)
  .then((r) => (r.ok ? (r.json() as Promise<PerguntaRevisao[]>) : Promise.reject(new Error(String(r.status)))))
  .then((todas) => (vistos().size || guardados().size || Object.keys(progresso.agenda()).length ? rodada(todas) : vazio(todas)))
  .catch(() => (estado.textContent = textos.erro!));
