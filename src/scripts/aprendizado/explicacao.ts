/**
 * A explicação ao lado: abre com qualquer seleção ou com um termo marcado, em três níveis na mesma folha.
 * O texto da página não sai do lugar e a seleção continua valendo, então copiar funciona como sempre.
 * Quem acha os termos é termos.ts; aqui fica só a tela.
 */
import type { Explicacoes, Palavra, Verbete } from "../../lib/aprendizado/dadosExplicacoes";
import type { Nota } from "../../lib/aprendizado/nota";
import type { TextosExplicacao } from "../../i18n/explicacao";
import { partesDoConceito } from "./explicacao-partes";
import { progresso } from "./progresso";
import { achar, comum, dicionario, direto, exato, noContexto, proximos, semCurtos, type Achado, type Dicionario } from "./termos";

const painel = document.querySelector<HTMLElement>("#explica")!;
const folha = painel.querySelector<HTMLElement>(".explica-folha")!;
const corpo = painel.querySelector<HTMLElement>(".explica-texto")!;
const aviso = document.querySelector<HTMLElement>("[data-explica-aviso]")!;
const pagina = document.querySelector<HTMLElement>("#conteudo")!;
const t = JSON.parse(painel.dataset.textos!) as TextosExplicacao;
const notas = JSON.parse(painel.dataset.notas!) as Nota[];
const aqui = location.pathname.replace(/(\.html|\/)$/, "");
const tituloDaPagina = () => (document.querySelector("h1")?.textContent ?? document.title).trim();

/** Onde selecionar não abre nada: o que a pessoa escreve, menus e a própria folha. */
const FORA = "textarea, input, select, [contenteditable=true], .comparar-sua, nav, .explica, .explica-volta";
const BLOCO = "p, li, dd, dt, td, th, label, legend, figcaption, blockquote, summary, h1, h2, h3, h4, .dec-frase";
/** Maior que isto, a pessoa está copiando a página, não tirando uma dúvida. */
const MAXIMO = 600;

type Alvo = { nota: Nota } | { verbete: Verbete } | { palavra: Palavra };
/** `dic` tem notas e conceitos; `todos` tem também as palavras, que nunca são marcadas no texto. */
interface Sabido { dados: Explicacoes; dic: Dicionario; todos: Dicionario }

let pedido: Promise<Sabido> | undefined;
/** Baixa uma vez. Se falhar, a próxima seleção tenta de novo. */
function saber(): Promise<Sabido> {
  return (pedido ??= fetch(painel.dataset.dados!)
    .then((r) => (r.ok ? (r.json() as Promise<Explicacoes>) : Promise.reject(new Error(String(r.status)))))
    .then((dados) => {
      const daPagina = notas.map((n, i) => ({ id: `nota:${i}`, nomes: n.nomes, pergunta: n.titulo, resposta: n.curta }));
      const conceitos = new Set(dados.verbetes.map((v) => v.id));
      const itens = [...daPagina, ...noContexto([...dados.verbetes, ...semCurtos(dados.palavras)], pagina.textContent!)];
      return { dados, dic: dicionario(itens.filter((i) => i.id.startsWith("nota:") || conceitos.has(i.id))), todos: dicionario(itens) };
    })
    .catch((erro: unknown) => {
      pedido = undefined;
      throw erro;
    }));
}
function alvoDe(id: string, s: Sabido): Alvo {
  if (id.startsWith("nota:")) return { nota: notas[Number(id.slice(5))]! };
  const verbete = s.dados.verbetes.find((v) => v.id === id);
  return verbete ? { verbete } : { palavra: s.dados.palavras.find((p) => p.id === id)! };
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, classe = "", ...filhos: (Node | string)[]) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  e.append(...filhos);
  return e;
}
function botao(texto: string, classe: string, aoTocar: (b: HTMLButtonElement) => void) {
  const b = el("button", classe, texto);
  b.type = "button";
  b.addEventListener("click", () => aoTocar(b));
  return b;
}

// ---------- abrir, crescer e fechar ----------

let origem: HTMLElement | undefined;
let trecho: Range | undefined;
/** O trecho que já abriu ou já foi fechado: a mesma seleção não abre de novo sozinha. */
let lido = "";
/** Trecho sem explicação ainda não anotado: só entra na lista quando a pessoa para de ajustar a seleção. */
let semNota = "";

const aberto = () => painel.dataset.nivel !== "";

/** Ao lado, se o trecho deixa espaço para a folha; senão, por baixo, como no celular. */
function colocar(alvo: Range | HTMLElement) {
  const no = alvo instanceof Range ? alvo.endContainer : alvo;
  const dentro = no instanceof Element ? no : no.parentElement!;
  const bloco = dentro.closest(".to-recibo, .to-situacao") ?? dentro.closest(BLOCO);
  let direita = alvo.getBoundingClientRect().right;
  if (bloco) {
    const linhas = document.createRange();
    linhas.selectNodeContents(bloco);
    direita = Math.max(direita, linhas.getBoundingClientRect().right);
  }
  const livre = document.documentElement.clientWidth - direita - 34;
  const lado = innerWidth > 980 && livre >= 250;
  painel.dataset.lugar = lado ? "lado" : "baixo";
  painel.style.setProperty("--livre", `${Math.round(livre)}px`);
}

/** Por baixo, a folha não pode cobrir o trecho: a página sobe só o que falta. */
function mostrarTrecho(alvo: Range | HTMLElement) {
  if (painel.dataset.lugar !== "baixo") return;
  const r = alvo.getBoundingClientRect();
  const topo = innerHeight - painel.offsetHeight - 24;
  const falta = Math.min(r.bottom - topo, r.top - 72);
  if (falta <= 0) return;
  const sobra = document.documentElement.scrollHeight - innerHeight - scrollY;
  if (sobra < falta) document.body.style.paddingBottom = `${Math.ceil(falta - sobra)}px`;
  scrollBy({ top: falta, behavior: document.documentElement.dataset.mov === "nao" ? "instant" : "smooth" });
}

const realce = "highlights" in CSS ? new Highlight() : undefined;
if (realce) CSS.highlights.set("trecho", realce);

function abrir(alvo: Range | HTMLElement, titulo: string, ...conteudo: (Node | string)[]) {
  anotarSemNota();
  document.querySelectorAll("[data-termo][aria-expanded=true]").forEach((x) => x.setAttribute("aria-expanded", "false"));
  realce?.clear();
  trecho = undefined;
  origem = undefined;
  if (alvo instanceof Range) {
    trecho = alvo.cloneRange();
    realce?.add(trecho);
  } else {
    origem = alvo;
    alvo.setAttribute("aria-expanded", "true");
  }
  colocar(alvo);
  corpo.replaceChildren(el("h2", "", titulo), ...conteudo);
  corpo.scrollTop = 0;
  painel.dataset.nivel = "rapido";
  mostrarTrecho(alvo);
  // Quem tocou no termo vai para a folha. Quem selecionou continua com a seleção, e Tab entra nela.
  if (origem) corpo.focus({ preventScroll: true });
  else aviso.textContent = t.abriu.replace("{t}", titulo);
}

/** Troca de nível na mesma folha: o texto muda de uma vez e só o papel cresce. */
function nivel(novo: "rapido" | "fundo") {
  const antes = folha.getBoundingClientRect();
  painel.dataset.nivel = novo;
  corpo.scrollTop = 0;
  corpo.focus({ preventScroll: true });
  const depois = folha.getBoundingClientRect();
  if (document.documentElement.dataset.mov === "nao") return;
  const de = `translate(${antes.left - depois.left}px, ${antes.top - depois.top}px) scale(${antes.width / depois.width}, ${antes.height / depois.height})`;
  folha.animate([{ transform: de }, { transform: "none" }], { duration: 340, easing: "cubic-bezier(.3, .75, .2, 1)" });
}

export function fechar(devolver: boolean) {
  if (!aberto()) return;
  const dentro = painel.contains(document.activeElement);
  painel.dataset.nivel = "";
  aviso.textContent = "";
  document.body.style.paddingBottom = "";
  origem?.setAttribute("aria-expanded", "false");
  realce?.clear();
  anotarSemNota();
  if (!devolver || !dentro) return;
  if (origem) origem.focus({ preventScroll: true });
  else if (trecho) {
    pagina.focus({ preventScroll: true });
    getSelection()?.removeAllRanges();
    getSelection()?.addRange(trecho);
  }
}

function anotarSemNota() {
  if (semNota) progresso.anotarTrecho(semNota, aqui || "/");
  semNota = "";
}

// ---------- exercício: nunca a solução ----------

interface Prova { conceitos: string[]; tentou: () => boolean; esconde: boolean }

const respondidas = new WeakSet<Element>();
document.addEventListener("resposta", (e) => {
  const chave = (e as CustomEvent<{ chave: string }>).detail.chave;
  (e.target as Element).querySelectorAll<HTMLElement>("fieldset").forEach((f) => f.dataset.chave === chave && respondidas.add(f));
});

/** O exercício em volta do trecho, os conceitos que ele cobra e se a pessoa já tentou. */
function provaDe(no: Node): Prova | undefined {
  const dentro = no instanceof Element ? no : no.parentElement!;
  const conceitos = dentro.closest<HTMLElement>("[data-explica-conceitos]")?.dataset.explicaConceitos?.split(" ") ?? [];
  const revisao = dentro.closest(".revisao .quiz");
  if (revisao) return { conceitos, esconde: true, tentou: () => !!revisao.querySelector(".retorno[data-certo], .comparar") };
  const pergunta = dentro.closest<HTMLElement>(".quiz fieldset");
  if (pergunta) return { conceitos: [pergunta.closest<HTMLElement>("[data-quiz]")!.dataset.quiz!], esconde: false, tentou: () => respondidas.has(pergunta) };
  const exercicio = dentro.closest<HTMLElement>(".exercicio");
  if (exercicio) {
    const id = exercicio.querySelector<HTMLElement>("[data-exercicio]")!.dataset.exercicio!;
    return { conceitos: [id.split(":")[0]!], esconde: false, tentou: () => !!progresso.resposta(`exercicio-feito:${id}`) || !!exercicio.querySelector(".exercicio-testes") };
  }
  const codigo = dentro.closest(".revisao-codigo");
  if (codigo) return { conceitos, esconde: true, tentou: () => codigo.querySelector<HTMLDetailsElement>(".rev-resposta")!.open };
  const passo = dentro.closest<HTMLElement>(".passo");
  if (passo) return { conceitos, esconde: false, tentou: () => !!passo.querySelector("textarea")?.value.trim() || !!passo.querySelector("details[open]") };
  const situacao = dentro.closest(".to-situacao");
  if (situacao) return { conceitos, esconde: false, tentou: () => !situacao.querySelector<HTMLElement>(".to-analise")!.hidden };
  return undefined;
}

// ---------- os três níveis ----------

function microaulas(chaves: string[], dados: Explicacoes, rotulo = t.microaulas) {
  const itens = chaves.flatMap((chave) => {
    const aula = dados.aulas[chave];
    if (!aula || aula[0] === aqui) return [];
    const [url, titulo] = aula;
    const link = el("a", "", titulo);
    link.href = url;
    link.addEventListener("click", () => sessionStorage.setItem(VOLTA, JSON.stringify({ destino: url.split("#")[0]!, url: aqui || "/", titulo: tituloDaPagina(), y: Math.round(scrollY) } satisfies Volta)));
    const salvar = botao("", "explica-salvar", (b) => pintar(b, progresso.alternarGuardado(chave)));
    const pintar = (b: HTMLButtonElement, salva: boolean) => {
      b.textContent = salva ? t.salva : t.salvar;
      b.setAttribute("aria-pressed", String(salva));
      b.setAttribute("aria-label", `${salva ? t.salva : t.salvar}: ${titulo}`);
    };
    pintar(salvar, progresso.guardados().includes(chave));
    return [el("li", "", link, salvar)];
  });
  return itens.length ? [el("h3", "", rotulo), el("ul", "", ...itens)] : [];
}

const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const paragrafos = (textos: string[]) => textos.map((x) => el("p", "", x));

/** Palavra sem aula própria: o texto inteiro cabe no primeiro nível, com a aula mais próxima embaixo. */
function definir(onde: Range | HTMLElement, p: Palavra, termo: string, s: Sabido) {
  const titulo = maiuscula(termo);
  const prova = provaDe(onde instanceof Range ? onde.commonAncestorContainer : onde);
  const segura = prova !== undefined && p.conceito !== undefined && prova.conceitos.includes(p.conceito) && !prova.tentou();
  if (segura && prova.esconde) return abrir(onde, titulo, el("p", "", t.entrega));
  const partes = (p.partes ?? []).flatMap(([nome, texto]) => [el("h3", "", nome), el("p", "", texto)]);
  abrir(onde, titulo, el("p", "", p.texto), ...partes, ...(segura ? [el("p", "explica-nota", t.segura)] : microaulas(p.aulas, s.dados, t.sobre)));
}

function explicar(onde: Range | HTMLElement, alvo: Alvo, termo: string, s: Sabido) {
  if ("palavra" in alvo) return definir(onde, alvo.palavra, termo, s);
  const nota = "nota" in alvo ? alvo.nota : undefined;
  const verbete = "verbete" in alvo ? alvo.verbete : undefined;
  const conceito = nota?.conceito ?? verbete!.id;
  const titulo = nota?.titulo ?? maiuscula(termo);
  const prova = provaDe(onde instanceof Range ? onde.commonAncestorContainer : onde);
  const segura = prova !== undefined && prova.conceitos.includes(conceito) && !prova.tentou();
  if (segura && prova.esconde) return abrir(onde, titulo, el("p", "", t.entrega));

  const curta = nota ? paragrafos([nota.curta]) : [el("p", "explica-pergunta", verbete!.pergunta), el("p", "", verbete!.resposta)];
  if (segura) return abrir(onde, titulo, ...curta, el("p", "explica-nota", t.segura));

  const partes = el("div", "explica-partes");
  if (nota) for (const [nome, texto] of nota.partes) partes.append(el("h3", "", nome), el("p", "", texto));
  let carregou = nota !== undefined;
  const mais = botao(t.aprofundar, "botao botao-forte explica-mais", () => {
    nivel("fundo");
    if (carregou) return;
    carregou = true;
    partes.replaceChildren(el("p", "explica-nota", t.carregando));
    partesDoConceito(s.dados.aulas[`conceito:${conceito}`]![0], conceito, termo).then(
      (nos) => partes.replaceChildren(...nos),
      () => {
        carregou = false;
        partes.replaceChildren(el("p", "explica-nota", t.erro));
      },
    );
  });
  const fundo = el("div", "explica-fundo", partes, ...microaulas(nota?.aulas ?? verbete!.aulas, s.dados), botao(t.menos, "explica-link", () => nivel("rapido")));
  abrir(onde, titulo, ...curta, mais, fundo);
}

/** Uma linha por termo; tocar abre a explicação dele na mesma folha. */
function escolhas(onde: Range, itens: { id: string; nome: string; termo: string }[], s: Sabido) {
  return el("ul", "", ...itens.map((i) => el("li", "", botao(i.nome, "explica-escolha", () => {
    explicar(onde, alvoDe(i.id, s), i.termo, s);
    corpo.focus({ preventScroll: true });
  }))));
}

function perguntaParaIA(texto: string, contexto: string) {
  const inteira = [t.pedido.replace("{pagina}", () => tituloDaPagina()).replace("{trecho}", () => texto), contexto && contexto !== texto ? t.contexto.replace("{contexto}", () => contexto) : ""].filter(Boolean).join(" ");
  const caixa = el("textarea", "explica-pedido");
  caixa.readOnly = true;
  caixa.rows = 5;
  caixa.hidden = true;
  caixa.value = inteira;
  caixa.setAttribute("aria-label", t.manual);
  const copiar = botao(t.copiar, "botao botao-forte explica-mais", async (b) => {
    try {
      await navigator.clipboard.writeText(inteira);
      b.textContent = t.copiada;
    } catch {
      b.textContent = t.manual;
      caixa.hidden = false;
      caixa.select();
    }
  });
  return [copiar, caixa];
}

/** Conceitos que a página já cita, menos o dela: são o melhor palpite quando o trecho não tem explicação. */
function daPagina(s: Sabido) {
  const urls = new Set([...pagina.querySelectorAll<HTMLAnchorElement>("a[href*='/conceito/']:not(.explica a)")].map((a) => a.getAttribute("href")));
  const ids = s.dados.verbetes.filter((v) => urls.has(s.dados.aulas[`conceito:${v.id}`]![0])).map((v) => v.id);
  return new Set([...ids, ...notas.map((n) => n.conceito)]);
}

/** Conceitos antes de palavras. Nome próprio precisa estar escrito como um: "go" em inglês não é a linguagem. */
function emOrdem(achados: Achado[], trecho: string, s: Sabido) {
  const palavra = (a: Achado) => s.dados.palavras.find((p) => p.id === a.id);
  return achados
    .filter((a) => !palavra(a) || a.texto === trecho || !comum(a.texto))
    .filter((a) => !palavra(a)?.proprio || /^[^\p{Ll}]/u.test(a.texto))
    .sort((a, b) => Number(!!palavra(a)) - Number(!!palavra(b)));
}

function contextoDe(alcance: Range) {
  const no = alcance.startContainer;
  const texto = (no instanceof Element ? no : no.parentElement!).closest(`${BLOCO}, pre`)?.textContent?.trim().replace(/\s+/g, " ") ?? "";
  return texto.length > 500 ? "" : texto;
}

async function lerSelecao() {
  const selecao = getSelection();
  if (!selecao || selecao.isCollapsed || !selecao.rangeCount) return;
  const alcance = selecao.getRangeAt(0);
  const no = alcance.commonAncestorContainer;
  const dentro = no instanceof Element ? no : no.parentElement!;
  if (!pagina.contains(dentro) || dentro.closest(FORA)) return;
  const texto = selecao.toString().trim().replace(/\s+/g, " ");
  if (texto === lido || (texto.length < 2 && !/^[CR]$/.test(texto)) || texto.length > MAXIMO || !/[\p{L}\p{N}]/u.test(texto)) return;
  lido = texto;
  let s: Sabido;
  try {
    s = await saber();
  } catch {
    lido = "";
    return abrir(alcance, texto.length > 40 ? t.rotulo : maiuscula(texto), el("p", "", t.erro));
  }
  if (lido !== texto || getSelection()?.isCollapsed) return; // mudou enquanto baixava
  // Ajustando as pontas da seleção, os pedaços do meio do caminho não são dúvidas.
  if (semNota && (texto.includes(semNota) || semNota.includes(texto))) semNota = "";

  const letra = exato(texto + (/^(\+\+|#)/.exec(alcance.endContainer.textContent!.slice(alcance.endOffset))?.[0] ?? ""), s.dados.palavras);
  if (letra) return explicar(alcance, { palavra: letra }, letra.nomes[0]!, s);
  const achados = emOrdem(achar(texto, s.todos), texto, s);
  const conceitos = achados.filter((a) => !("palavra" in alvoDe(a.id, s)));
  const certo = direto(texto, conceitos.length ? conceitos : achados);
  if (certo) return explicar(alcance, alvoDe(certo.id, s), certo.texto, s);
  const citado = () => el("p", "explica-trecho", `“${texto.length > 140 ? `${texto.slice(0, 140)}…` : texto}”`);
  if (achados.length) {
    return abrir(alcance, t.termos, citado(), escolhas(alcance, achados.slice(0, 6).map((a) => ({ id: a.id, nome: maiuscula(a.texto), termo: a.texto })), s), ...perguntaParaIA(texto, contextoDe(alcance)));
  }
  const outros = s.dados.verbetes.filter((v) => s.dados.aulas[`conceito:${v.id}`]![0] !== aqui);
  const perto = proximos(texto, outros, daPagina(s)).map((id) => {
    const v = s.dados.verbetes.find((x) => x.id === id)!;
    return { id, nome: v.pergunta, termo: v.nomes[1] ?? v.nomes[0]! };
  });
  abrir(alcance, t.semTitulo, citado(), ...(perto.length ? [el("h3", "", t.talvez), escolhas(alcance, perto, s)] : []), ...perguntaParaIA(texto, contextoDe(alcance)));
  semNota = texto;
}

// ---------- seleção, toque e teclado ----------

let relogio: ReturnType<typeof setTimeout> | undefined;
let apertado = false;
let toque = false;
let inicio: { x: number; y: number; fora: boolean } | undefined;

/** No toque, espera a pessoa largar as pontas da seleção: a folha não disputa a vez com o menu de copiar do aparelho. */
function agendar() {
  clearTimeout(relogio);
  relogio = setTimeout(() => void (apertado || lerSelecao()), toque ? 550 : 180);
}
document.addEventListener("selectionchange", () => {
  if (getSelection()?.isCollapsed !== false) {
    clearTimeout(relogio);
    lido = "";
    // No iPhone, tocar fora só desfaz a seleção, sem clique nenhum.
    if (toque && trecho && inicio?.fora) fechar(false);
    return;
  }
  agendar();
});

const nossa = (alvo: EventTarget | null) => alvo instanceof Element && alvo.closest(".explica, [data-termo]") !== null;
document.addEventListener("pointerdown", (e) => {
  toque = e.pointerType !== "mouse";
  apertado = !toque;
  inicio = { x: e.clientX, y: e.clientY, fora: !nossa(e.target) };
}, { passive: true });
document.addEventListener("pointerup", (e) => {
  apertado = false;
  if (getSelection()?.isCollapsed === false) agendar();
  if (!inicio?.fora || Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) > 10) return;
  setTimeout(() => getSelection()?.isCollapsed !== false && fechar(false), 50);
}, { passive: true });
document.addEventListener("pointercancel", () => (apertado = false), { passive: true });

async function abrirTermo(termo: HTMLElement) {
  if (origem === termo && aberto()) return fechar(true);
  let s: Sabido;
  try {
    s = await saber();
  } catch {
    return abrir(termo, maiuscula(termo.textContent!), el("p", "", t.erro));
  }
  const [achado] = achar(termo.textContent!, s.dic);
  if (achado) explicar(termo, alvoDe(achado.id, s), achado.texto, s);
}
document.addEventListener("click", (e) => {
  const termo = (e.target as Element).closest<HTMLElement>("[data-termo]");
  // Arrastar por cima de um termo para copiar também termina em clique.
  if (termo && getSelection()?.isCollapsed !== false) void abrirTermo(termo);
});
document.addEventListener("keydown", (e) => {
  const termo = e.target instanceof HTMLElement ? e.target.closest<HTMLElement>("[data-termo]") : null;
  if (termo && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    void abrirTermo(termo);
  } else if (e.key === "Escape") {
    fechar(true);
  } else if (e.key === "Tab" && !e.shiftKey && aberto() && trecho && !painel.contains(document.activeElement)) {
    e.preventDefault();
    corpo.focus({ preventScroll: true });
  }
});
painel.querySelector(".explica-fechar")!.addEventListener("click", () => fechar(true));

// ---------- termos marcados ----------

/** Só texto corrido recebe marca. */
const MARCAVEIS = ":is(.prosa, .resposta, .rico, .exercicio, .to-recibo) :is(p, li)";
/** Marca de leve a primeira vez de cada termo, no máximo um por parágrafo, e nunca o assunto da própria página. */
function marcar(s: Sabido) {
  const vistos = new Set([...pagina.querySelectorAll("article[id]")].map((a) => a.id));
  const blocos = pagina.querySelectorAll<HTMLElement>(MARCAVEIS);
  for (const bloco of blocos) {
    if (bloco.closest(".fim, .explique, .bancada, .terminal") || bloco.querySelector("p, li")) continue;
    const textos = document.createTreeWalker(bloco, NodeFilter.SHOW_TEXT);
    while (textos.nextNode()) {
      const no = textos.currentNode as Text;
      if (no.parentElement!.closest("a, button, code, label, summary, [data-termo]")) continue;
      const achado = achar(no.data, s.dic, false).find((a) => !vistos.has(a.id));
      if (!achado) continue;
      vistos.add(achado.id);
      const alvo = no.splitText(achado.inicio);
      alvo.splitText(achado.fim - achado.inicio);
      const termo = el("span", "termo");
      termo.dataset.termo = "";
      termo.tabIndex = 0;
      termo.setAttribute("role", "button");
      termo.setAttribute("aria-expanded", "false");
      alvo.replaceWith(termo);
      termo.append(alvo);
      break;
    }
  }
}
const semPressa = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 300));
// Sem texto corrido, os dados só baixam quando a pessoa seleciona.
if (pagina.querySelector(MARCAVEIS)) semPressa(() => void saber().then(marcar, () => {}));

// ---------- voltar ao ponto da leitura ----------

interface Volta { destino: string; url: string; titulo: string; y: number }
const VOLTA = "explica:volta";
const PONTO = "explica:ponto";
function lerSessao<T>(chave: string): T | undefined {
  try {
    return JSON.parse(sessionStorage.getItem(chave) ?? "null") ?? undefined;
  } catch {
    return undefined;
  }
}
const ponto = lerSessao<Volta>(PONTO);
if (ponto) {
  sessionStorage.removeItem(PONTO);
  if (ponto.url === (aqui || "/")) addEventListener("load", () => scrollTo({ top: ponto.y, behavior: "instant" }));
}
const volta = lerSessao<Volta>(VOLTA);
if (volta?.destino === aqui) {
  const link = el("a", "explica-volta", el("span", "", t.voltar.replace("{t}", () => volta.titulo)));
  link.href = volta.url;
  link.addEventListener("click", (e) => {
    sessionStorage.removeItem(VOLTA);
    sessionStorage.setItem(PONTO, JSON.stringify(volta));
    // Veio direto de lá: voltar no histórico devolve a página como estava.
    if (e.ctrlKey || e.metaKey || e.shiftKey || !document.referrer || new URL(document.referrer).pathname !== volta.url) return;
    e.preventDefault();
    history.back();
  });
  pagina.append(link);
}
