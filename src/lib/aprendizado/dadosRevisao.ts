/** As perguntas de todos os conceitos num arquivo só por idioma, baixado apenas pela página de revisão. */
import type { Lang } from "../../i18n/aprendizado";
import { conteudo } from "./conteudo";
import { rotas } from "./rotas";
import { embaralhar } from "./embaralhar";
import { chaveDaPergunta } from "./chave";

export interface PerguntaRevisao {
  chave: string;
  conceito: string;
  nivel: number;
  /** A pergunta do conceito e a resposta curta dela. */
  titulo: string;
  resposta: string;
  url: string;
  pergunta: string;
  /** A pergunta do próprio conceito não tem alternativas: só se responde escrevendo. */
  alternativas: { texto: string; explica: string; correta: boolean }[];
  soAlternativas: boolean;
}

/** Em cada conceito vem primeiro a pergunta dele, para explicar por inteiro; depois as do quiz. */
export async function dadosRevisao(lang: Lang): Promise<PerguntaRevisao[]> {
  const { conceitos } = await conteudo();
  return conceitos.flatMap(({ id, data: c }) => {
    const comum = { conceito: id, nivel: c.nivel, titulo: c.pergunta[lang], resposta: c.resposta[lang], url: rotas.conceito(lang, id) };
    return [
      { ...comum, chave: `${id}:explique`, pergunta: c.pergunta[lang], alternativas: [], soAlternativas: false },
      ...c.quiz.map((p, i) => ({
        ...comum,
        chave: chaveDaPergunta(id, p.pergunta.pt),
        pergunta: p.pergunta[lang],
        alternativas: embaralhar(p.alternativas, `${id}-${i}`).map((a) => ({ texto: a.texto[lang], explica: a.explica[lang], correta: a.correta })),
        soAlternativas: p.so_alternativas,
      })),
    ];
  });
}
