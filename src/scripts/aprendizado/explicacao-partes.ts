/** O nível Aprofundar: pedaços do texto do conceito, tirados da página dele, para o texto existir uma vez só. */

const NAO_USAR = /^(quando não|quando você não|cuidados?$|when not|when you need not|when it is not|limits?$)/i;
/** Código mais comprido que isto não cabe na folha: fica para a microaula. */
const LINHAS = 14;

interface Secao { titulo: string; nos: Element[] }

/** Só o que se lê. Editor, simulação e figura precisam da página inteira. O palpite vira pergunta e resposta. */
function limpar(no: Element): Element[] {
  if (no.matches(".palpite")) {
    const pergunta = document.createElement("p");
    pergunta.append(Object.assign(document.createElement("b"), { textContent: no.querySelector(".palpite-pergunta")?.textContent ?? "" }));
    return [pergunta, ...[...no.querySelector(".palpite-resposta")!.children].flatMap(limpar)];
  }
  if (!no.matches("p, ul, ol, pre, blockquote, table, h3")) return [];
  if (no.matches("pre") && no.textContent!.trim().split("\n").length > LINHAS) return [];
  const copia = document.importNode(no, true);
  for (const x of [copia, ...copia.querySelectorAll("[id]")]) x.removeAttribute("id");
  return [copia];
}

function secoes(prosa: Element): Secao[] {
  const lista: Secao[] = [{ titulo: "", nos: [] }];
  for (const no of prosa.children) {
    if (no.matches("h2")) lista.push({ titulo: no.textContent!.trim(), nos: [] });
    else lista.at(-1)!.nos.push(...limpar(no));
  }
  return lista;
}

const paginas = new Map<string, Promise<Secao[]>>();
function ler(url: string, id: string) {
  let pronta = paginas.get(url);
  if (!pronta) {
    pronta = fetch(url)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
      .then((html) => secoes(new DOMParser().parseFromString(html, "text/html").getElementById(id)!.querySelector(".prosa")!));
    pronta.catch(() => paginas.delete(url));
    paginas.set(url, pronta);
  }
  return pronta;
}

/** O porquê com o exemplo, a seção que fala do termo procurado e quando não usar. */
export async function partesDoConceito(url: string, id: string, termo: string): Promise<Node[]> {
  const todas = await ler(url, id);
  const [abertura, primeira] = todas;
  const doTermo = todas.find((s) => s.titulo.toLowerCase().includes(termo.toLowerCase()));
  const limite = todas.find((s) => NAO_USAR.test(s.titulo));
  const escolhidas = [...new Set([abertura, primeira, doTermo, limite])].filter((s) => s !== undefined && s.nos.length > 0);
  return escolhidas.flatMap((s) => {
    const titulo = Object.assign(document.createElement("h3"), { textContent: s!.titulo });
    return [...(s!.titulo ? [titulo] : []), ...s!.nos.map((n) => n.cloneNode(true))];
  });
}
