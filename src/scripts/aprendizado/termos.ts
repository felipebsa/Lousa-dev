/** Acha, em um trecho, os termos que o site sabe explicar. Funções puras; quem mostra é explicacao.ts. */
export interface Nomeado { id: string; nomes: string[]; pergunta: string; resposta: string }
/** `texto` é como o termo está escrito no trecho. */
export interface Achado { id: string; texto: string; inicio: number; fim: number }

/** Sem acento, minúsculo e no singular ("imagens" e "imagem" viram "imagen", como "tokens" e "token"). "N+1", "tenant_id" e "std::map" ficam inteiros. */
export function normal(palavra: string): string {
  const p = palavra.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  if (p.length < 4 || /[^a-z]/.test(p)) return p;
  return p.replace(/coes$/, "cao").replace(/oes$/, "ao").replace(/ais$/, "al").replace(/([^s])s$/, "$1").replace(/m$/, "n");
}

interface Pedaco { norma: string; inicio: number; fim: number }
const PEDACO = /[\p{L}\p{N}]+(?:[_+:.\-*][_+:.\-]*[\p{L}\p{N}]+)*/gu;
function pedacos(texto: string): Pedaco[] {
  return [...texto.matchAll(PEDACO)].flatMap((m) => {
    const inteiro = { norma: normal(m[0]), inicio: m.index, fim: m.index + m[0].length };
    // "session.query" também é "session" e "query"; "n+1" não se divide.
    const partes = /[.:-]/.test(m[0]) ? [...m[0].matchAll(/[\p{L}\p{N}_+]+/gu)] : [];
    return partes.length > 1 ? [inteiro, ...partes.map((p) => ({ norma: normal(p[0]), inicio: m.index + p.index, fim: m.index + p.index + p[0].length }))] : [inteiro];
  });
}
const chaveDe = (nome: string) => (nome.match(PEDACO) ?? [nome]).map(normal).join(" ");

/** Palavras que são termo em algum lugar e palavra comum em quase todos: abrem se a pessoa selecionar só elas, e não são marcadas no texto. */
const COMUNS = new Set(
  ("acumulado agrupar anotacao avaliacao between cabecalho camada captura caso check class client coluna configuracao contexto cor correlacao count destaque dinheiro em endereco enter enxugar evento exists fr gerador habilidade head in index inspiracao interface limit log modulo null over paleta permissao prop proximidade ramo redundancia referencia rem repeticao request rota server stack teclado this union unique validacao vetor volume with yield " +
    "array branch check commit data dom ferramenta json motion pacote pipe process query rank rest retry session stream string tema type update").split(" ").map(normal),
);

export interface Dicionario { exatos: Map<string, string[]>; maior: number }

export function dicionario(verbetes: Nomeado[]): Dicionario {
  const notas = new Map<string, [string, number][]>();
  let maior = 1;
  for (const v of verbetes) {
    v.nomes.forEach((nome, i) => {
      const chave = chaveDe(nome);
      if (!chave) return;
      maior = Math.max(maior, chave.split(" ").length);
      const lista = notas.get(chave) ?? [];
      if (!lista.some(([id]) => id === v.id)) lista.push([v.id, i]);
      notas.set(chave, lista);
    });
  }
  // Dois conceitos com o mesmo nome: ganha aquele em que o nome é mais importante.
  return { exatos: new Map([...notas].map(([k, l]) => [k, l.sort((a, b) => a[1] - b[1]).map(([id]) => id)])), maior };
}

const DE_LOGIN = /\b(JWT|CSRF|OAuth|login)\b/i;
const DE_IA = /\b(LLMs?|IA|AI|prompts?|embeddings?)\b|tokeniza|modelos? de linguagem|language models?/i;
/** "Token" é um no login e outro na IA: vale o do assunto da página. Sem pista nenhuma, ninguém explica. */
export function noContexto<T extends Nomeado>(verbetes: T[], pagina: string): T[] {
  const ia = DE_IA.test(pagina) && !/\b(JWT|CSRF)\b/.test(pagina) || /tokeniza/i.test(pagina);
  if (ia) return verbetes;
  const login = DE_LOGIN.test(pagina);
  return verbetes.map((v) => {
    if (v.id === "token") return { ...v, nomes: v.nomes.filter((n) => normal(n) !== "token") };
    return login && v.id === "sessao-e-token" ? { ...v, nomes: [...v.nomes, "token"] } : v;
  });
}

/** Todos os termos do trecho, do começo ao fim, sem repetir conceito. O nome mais comprido ganha: "índice composto" não vira "índice". */
export function achar(texto: string, d: Dicionario, comuns = true): Achado[] {
  const p = pedacos(texto);
  const achados: Achado[] = [];
  const vistos = new Set<string>();
  let livre = 0;
  for (let i = 0; i < p.length; i++) {
    if (p[i]!.inicio < livre) continue;
    for (let n = Math.min(d.maior, p.length - i); n > 0; n--) {
      const grupo = p.slice(i, i + n);
      const chave = grupo.map((x) => x.norma).join(" ");
      const id = d.exatos.get(chave)?.[0];
      const ligado = grupo.every((x, j) => !j || (x.inicio >= grupo[j - 1]!.fim && /^[\s\-_]*$/.test(texto.slice(grupo[j - 1]!.fim, x.inicio))));
      if (!id || !ligado || (!comuns && (COMUNS.has(chave) || chave.length < 3 || /^\d+$/.test(chave)))) continue;
      const inicio = grupo[0]!.inicio;
      const fim = grupo.at(-1)!.fim;
      livre = fim;
      if (!vistos.has(id)) achados.push({ id, texto: texto.slice(inicio, fim), inicio, fim });
      vistos.add(id);
      break;
    }
  }
  return achados;
}

/** O trecho é o próprio termo, sozinho ou com até três palavras em volta. Senão, a pessoa escolhe na lista. */
export function direto(trecho: string, achados: Achado[]): Achado | undefined {
  const [unico, outro] = achados;
  if (!unico || outro) return undefined;
  return (trecho.match(PEDACO) ?? []).length - (unico.texto.match(PEDACO) ?? []).length <= 3 ? unico : undefined;
}

const VAZIAS = new Set(
  ("para como mais uma que com sem por dos das nos nas pelo pela isso esse essa este esta ele ela eles elas quando onde porque qual quem seu sua ser sao foi tem ter faz pode cada todo toda ainda entre sobre mesmo depois antes muito aqui voce nao " +
    "the and for with that this from what when where does your you are not can how why one each into than then").split(" ").map(normal),
);
const palavras = (texto: string) => new Set(pedacos(texto).map((x) => x.norma).filter((w) => w.length > 2 && !VAZIAS.has(w)));

/** Os conceitos mais próximos do trecho: os que a página já liga e os que têm pelo menos duas palavras raras em comum com ele. */
export function proximos(trecho: string, verbetes: Nomeado[], daPagina: ReadonlySet<string> = new Set(), quantos = 3): string[] {
  const alvo = [...palavras(trecho)];
  const textos = verbetes.map((v) => ({ id: v.id, nome: palavras(`${v.nomes.join(" ")} ${v.pergunta}`), resto: palavras(v.resposta) }));
  const peso = new Map(alvo.map((w) => [w, Math.log(verbetes.length / (1 + textos.filter((t) => t.nome.has(w) || t.resto.has(w)).length))]));
  return textos
    .map((t) => {
      const comuns = alvo.filter((w) => t.nome.has(w) || t.resto.has(w));
      const nota = comuns.reduce((s, w) => s + (t.nome.has(w) ? 2 : 1) * Math.max(peso.get(w)!, 0), 0);
      return { id: t.id, nota: daPagina.has(t.id) ? nota + 10 : comuns.length > 1 && nota > 10 ? nota : 0 };
    })
    .filter((t) => t.nota > 0)
    .sort((a, b) => b.nota - a.nota)
    .slice(0, quantos)
    .map((t) => t.id);
}
