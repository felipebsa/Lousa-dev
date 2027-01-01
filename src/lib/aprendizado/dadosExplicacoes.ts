/** O que a explicação ao lado sabe, num arquivo só por idioma: conceitos e palavras, com os nomes pelos quais são achados, e as microaulas. */
import { getCollection } from "astro:content";
import type { Lang } from "../../i18n/aprendizado";
import { conteudo } from "./conteudo";
import { nomesRepetidos } from "../../scripts/aprendizado/termos";
import { rotas } from "./rotas";
import { stacks } from "./stacks";
import { tradeOffs } from "./trade-offs";

export interface Verbete {
  id: string;
  /** Apelidos e o próprio id, do mais certo ao menos. */
  nomes: string[];
  pergunta: string;
  resposta: string;
  /** Chaves de microaulas ligadas, a dele primeiro. */
  aulas: string[];
}
/** Uma microaula: [endereço, título]. */
export type Aulas = Record<string, [string, string]>;
/** O que não tem aula própria: palavras.yaml, ferramentas e linguagens do painel de stacks. */
export interface Palavra {
  id: string;
  nomes: string[];
  texto: string;
  partes?: [titulo: string, texto: string][];
  conceito?: string;
  aulas: string[];
  /** Nome próprio: só vale escrito com a mesma inicial ("Go", não "go"). */
  proprio?: true;
}
export interface Explicacoes { verbetes: Verbete[]; palavras: Palavra[]; aulas: Aulas }

const MAXIMO = 4;

export async function dadosExplicacoes(lang: Lang): Promise<Explicacoes> {
  const { conceitos, perguntas } = await conteudo();
  const decisoes = await tradeOffs();
  const sequencias = perguntas.filter((p) => p.data.titulo && p.data.passos.length > 2);
  const existe = new Set(conceitos.map((c) => c.id));
  const { linguagens, tecnologias } = await stacks();
  const aulas: Aulas = Object.fromEntries([
    ...conceitos.map((c) => [`conceito:${c.id}`, [rotas.conceito(lang, c.id), c.data.pergunta[lang]]]),
    ...decisoes.map((d) => [`trade-off:${d.id}`, [rotas.tradeOff(lang, d.id), d.data.pergunta[lang]]]),
    ...sequencias.map((p) => [`pergunta:${p.id}`, [rotas.pergunta(lang, p.id), p.data.titulo![lang].replaceAll("`", "")]]),
    ...linguagens.map((l) => [`linguagem:${l.id}`, [rotas.linguagem(lang, l.id), l.data.nome]]),
    ...tecnologias.map((x) => [`tecnologia:${x.id}`, [rotas.tecnologia(lang, x.id), x.data.nome]]),
  ]);
  const verbetes = conceitos.map(({ id, data: c }) => ({
    id,
    nomes: [id.replaceAll("-", " "), ...c.apelidos[lang]],
    pergunta: c.pergunta[lang],
    resposta: c.resposta[lang],
    aulas: [
      `conceito:${id}`,
      ...decisoes.filter((d) => d.data.conceitos.includes(id)).slice(0, 1).map((d) => `trade-off:${d.id}`),
      ...sequencias.filter((p) => p.data.conceitos.includes(id)).slice(0, 1).map((p) => `pergunta:${p.id}`),
      ...[...c.relacionados, ...c.prerequisitos].filter((r) => existe.has(r)).map((r) => `conceito:${r}`),
    ].slice(0, MAXIMO),
  }));
  const ficha = { pt: { quando: "Quando usar", cuidado: "Cuidado" }, en: { quando: "When to use it", cuidado: "Watch out" } }[lang];
  const palavras: Palavra[] = [
    ...(await getCollection("palavras")).map(({ id, data: p }) => {
      if (p.conceito && !existe.has(p.conceito)) throw new Error(`palavras.yaml, ${id}: o conceito "${p.conceito}" não existe`);
      return { id, nomes: p.nomes[lang], texto: p.texto[lang], conceito: p.conceito, aulas: p.conceito ? [`conceito:${p.conceito}`] : [] };
    }),
    ...linguagens.map((l) => ({ id: `linguagem:${l.id}`, nomes: [l.data.nome], texto: l.data.oque[lang], aulas: [`linguagem:${l.id}`], proprio: true as const })),
    ...tecnologias.map((x) => ({
      id: `tecnologia:${x.id}`,
      nomes: [x.data.nome],
      texto: x.data.faz[lang],
      partes: [[ficha.quando, x.data.quando[lang]], [ficha.cuidado, x.data.cuidado[lang]]] as [string, string][],
      aulas: [`tecnologia:${x.id}`, ...x.data.aqui.map((a) => a.replace("conceitos/", "conceito:").replace("trade-offs/", "trade-off:")).filter((a) => aulas[a])].slice(0, 3),
      proprio: true as const,
    })),
  ];
  // Ferramenta que já é apelido de um conceito abre o conceito.
  const deConceito = new Set(nomesRepetidos(verbetes, palavras.filter((p) => p.proprio)));
  for (const p of palavras) if (p.proprio) p.nomes = p.nomes.filter((n) => !deConceito.has(n));
  const repetidos = nomesRepetidos(verbetes, palavras);
  if (repetidos.length) throw new Error(`palavras.yaml (${lang}): estes nomes já são de um conceito ou de outra palavra: ${repetidos.join(", ")}`);
  return { verbetes, palavras, aulas };
}
