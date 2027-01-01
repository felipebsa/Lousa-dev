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

/** O que está sendo escrito agora: no celular, trocar de aplicativo pode recarregar a página. */
const RASCUNHO = "lousa:revisar:rascunho";
const rascunho = {
  ler(chave: string) {
    try {
      const r = JSON.parse(sessionStorage.getItem(RASCUNHO) ?? "null") as { chave?: unknown; texto?: unknown } | null;
      return r?.chave === chave && typeof r.texto === "string" ? r.texto : "";
    } catch {
      return "";
    }
  },
  guardar(chave: string, texto: string) {
    try {
      sessionStorage.setItem(RASCUNHO, JSON.stringify({ chave, texto }));
    } catch {
      // navegador sem armazenamento: o texto vale enquanto a página está aberta
    }
  },
  limpar() {
    try {
      sessionStorage.removeItem(RASCUNHO);
    } catch {
      // nada guardado
    }
  },
};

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

    const assunto = el("p", "revisao-assunto", p.titulo);
    assunto.hidden = p.titulo === p.pergunta;
    const cartao = el("div", "quiz", assunto);
    cartao.dataset.explicaConceitos = p.conceito;
    if (p.soAlternativas || !primeira) cartao.append(alternativas(p, primeira));
    else cartao.append(escrita(p, cartao));
    palco.replaceChildren(cartao);
    mostrarDepois(fila.slice(i + 1), p.titulo);
    if (i > 0) cartao.querySelector<HTMLElement>(".revisao-pergunta")!.focus();
  }

  function seguir() {
    i++;
    if (i < fila.length) mostrar();
    else fim(todas, acertos, total, erradas);
  }

  /** O que a pessoa respondeu de primeira. Sem saber explicar, a pergunta fica para outro dia. */
  function anotar(p: PerguntaRevisao, certo: boolean, outroDia = false) {
    progresso.responder(p.conceito, certo);
    if (outroDia) progresso.adiar(p.chave);
    else progresso.revisar(p.chave, certo);
    if (certo) acertos++;
    else erradas.set(p.conceito, p);
  }

  /** A pessoa explica, compara com a explicação e diz se já sabe. */
  function escrita(p: PerguntaRevisao, cartao: HTMLElement) {
    const titulo = el("h2", "revisao-pergunta", p.pergunta);
    titulo.tabIndex = -1;
    const caixa = el("textarea");
    caixa.rows = 4;
    caixa.placeholder = textos.dica!;
    caixa.value = rascunho.ler(p.chave);
    caixa.addEventListener("input", () => rascunho.guardar(p.chave, caixa.value));
    const rotulo = el("label", "escrita-rotulo", el("span", "", textos.escreva!), caixa);
    const aviso = el("p", "revisao-nota");
    aviso.setAttribute("role", "status");

    const comparar = () => {
      if (!caixa.value.trim()) {
        aviso.textContent = textos.vazia!;
        caixa.focus();
        return;
      }
      mostrarExplicacao(caixa.value.trim());
    };
    const acoes = el("div", "escrita-acoes", botao(textos.comparar!, comparar, "botao botao-forte"), botao(textos.naoLembro!, () => mostrarExplicacao(""), "escrita-quieto"));
    if (p.alternativas.length)
      acoes.append(
        botao(
          textos.verAlternativas!,
          () => {
            rascunho.limpar();
            cartao.querySelector(".escrita")!.replaceWith(alternativas(p, true));
            cartao.querySelector<HTMLElement>(".revisao-pergunta")!.focus();
          },
          "escrita-quieto",
        ),
      );
    const corpo = el("div", "escrita-corpo", rotulo, acoes, aviso);

    function mostrarExplicacao(sua: string) {
      const guardada = `revisar:${p.chave}`;
      const antes = progresso.resposta(guardada);
      rascunho.limpar();
      const bloco = el("div", "comparar");
      if (sua) {
        progresso.salvarResposta(guardada, sua);
        bloco.append(el("div", "comparar-sua", el("h3", "rotulo", textos.sua!), el("p", "", sua)));
      }
      const certa = p.alternativas.find((a) => a.correta);
      const explicacao = el("div", "comparar-certa", el("h3", "rotulo", textos.explicacao!));
      if (certa) explicacao.append(el("p", "comparar-direta", certa.texto), el("p", "", certa.explica));
      explicacao.append(el("p", "", p.resposta));
      bloco.append(explicacao);
      if (antes && antes !== sua) bloco.append(el("details", "comparar-sua", el("summary", "", textos.antes!), el("p", "", antes)));
      const conceito = link(textos.abrirConceito!, p.url);
      conceito.target = "_blank";
      bloco.append(el("p", "", conceito));

      const decidir = (certo: boolean) => () => {
        anotar(p, certo, !certo);
        seguir();
      };
      if (sua) bloco.append(el("div", "escrita-acoes", botao(textos.jaSei!, decidir(true), "botao botao-forte"), botao(textos.outroDia!, decidir(false), "escrita-quieto")));
      else {
        anotar(p, false, true);
        bloco.append(el("p", "revisao-nota", textos.amanha!), botao(i + 1 < fila.length ? textos.proxima! : textos.verResultado!, seguir, "botao botao-forte"));
      }
      corpo.replaceWith(bloco);
      const primeiro = bloco.querySelector<HTMLElement>("h3")!;
      primeiro.tabIndex = -1;
      primeiro.focus({ preventScroll: true });
      if (titulo.getBoundingClientRect().top < 0) titulo.scrollIntoView({ block: "start" });
    }

    return el("div", "escrita", titulo, corpo);
  }

  function alternativas(p: PerguntaRevisao, primeira: boolean) {
    const grupo = el("fieldset");
    const legenda = el("legend", "revisao-pergunta", p.pergunta);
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
        anotar(p, certo);
        if (!certo) {
          repetidas.add(p.chave);
          fila.push(p); // volta no fim da rodada
          explicacao.append(el("p", "revisao-nota", textos.denovo!));
        }
      }
      const conceito = link(textos.abrirConceito!, p.url);
      conceito.target = "_blank";
      const resposta = el("div", "resposta", el("b", "", textos.resposta!), el("p", "", p.resposta));
      const proxima = botao(i + 1 < fila.length ? textos.proxima! : textos.verResultado!, seguir, "botao botao-forte");
      explicacao.append(resposta, el("p", "", conceito), proxima);
      proxima.focus({ preventScroll: true });
    });

    grupo.append(legenda, opcoes, conferir, retorno, explicacao);
    return grupo;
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
