/** Tudo o que "Sua pilha" precisa no navegador, com as ligações conferidas. */
import { getCollection } from "astro:content";
import type { Lang } from "../../i18n/aprendizado";
import { conteudo } from "./conteudo";
import { validarDiagnostico, type Mapa } from "./diagnostico";
import { rotas } from "./rotas";
import { stacks } from "./stacks";

export interface DadosPilha extends Mapa {
  pecas: Record<string, Mapa["pecas"][string] & { nome: string; imagem: string; href: string }>;
  conceitos: Record<string, { titulo: string; url: string }>;
  carreiras: Record<string, { nome: string; passos: string[] }>;
}

export async function dadosPilha(lang: Lang): Promise<DadosPilha> {
  const [{ linguagens, tecnologias, caminhos, carreiras, peca }, { conceitos }, itens] = await Promise.all([stacks(), conteudo(), getCollection("diagnostico")]);
  const passos = Object.fromEntries(caminhos.map((c) => [c.id, c.data.passos.map(({ itens, ou }) => ({ itens, ou }))]));
  const todas = [...linguagens.map((l) => ({ id: l.id, linguagem: true })), ...tecnologias.map((t) => ({ id: t.id, linguagem: false }))];
  const erros = validarDiagnostico(itens.map((i) => ({ id: i.id, ...i.data })), todas, conceitos.map((c) => c.id), passos);
  if (erros.length) throw new Error(`Sua pilha com problema:\n- ${erros.join("\n- ")}`);
  const usados = new Set(itens.flatMap((i) => i.data.estudar));
  return {
    pecas: Object.fromEntries(todas.map(({ id, linguagem }) => {
      const { nome, imagem, href } = peca(lang, id);
      const d = itens.find((i) => i.id === id)?.data;
      return [id, { nome, imagem, href, linguagem, estudar: d?.estudar ?? [], serve: d?.serve ?? [] }];
    })),
    caminhos: passos,
    conceitos: Object.fromEntries(conceitos.filter((c) => usados.has(c.id)).map((c) => [c.id, { titulo: c.data.pergunta[lang], url: rotas.conceito(lang, c.id) }])),
    carreiras: Object.fromEntries(carreiras.map((c) => [c.id, { nome: c.data.nome[lang], passos: caminhos.find((x) => x.id === c.id)!.data.passos.map((p) => p.titulo[lang]) }])),
  };
}
