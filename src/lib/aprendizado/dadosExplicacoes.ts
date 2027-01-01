/** O que a explicação ao lado sabe, num arquivo só por idioma: os conceitos, com os nomes pelos quais são achados, e as decisões. */
import type { Lang } from "../../i18n/aprendizado";
import { conteudo } from "./conteudo";
import { rotas } from "./rotas";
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
export interface Explicacoes { verbetes: Verbete[]; aulas: Aulas }

const MAXIMO = 4;

export async function dadosExplicacoes(lang: Lang): Promise<Explicacoes> {
  const { conceitos, perguntas } = await conteudo();
  const decisoes = await tradeOffs();
  const sequencias = perguntas.filter((p) => p.data.titulo && p.data.passos.length > 2);
  const existe = new Set(conceitos.map((c) => c.id));
  const aulas: Aulas = Object.fromEntries([
    ...conceitos.map((c) => [`conceito:${c.id}`, [rotas.conceito(lang, c.id), c.data.pergunta[lang]]]),
    ...decisoes.map((d) => [`trade-off:${d.id}`, [rotas.tradeOff(lang, d.id), d.data.pergunta[lang]]]),
    ...sequencias.map((p) => [`pergunta:${p.id}`, [rotas.pergunta(lang, p.id), p.data.titulo![lang].replaceAll("`", "")]]),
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
  return { verbetes, aulas };
}
