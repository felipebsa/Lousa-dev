/** Qual desenho de papel cada assunto e cada página usam. Os arquivos ficam em public/papel/assunto. */
const DESENHOS = new Set(Object.keys(import.meta.glob("../../../public/papel/assunto/*.webp")).map((a) => a.split("/").pop()!.replace(".webp", "")));

/** Tema de pergunta e de trade-off que tem outro nome nas trilhas. */
const TRILHA: Record<string, string> = { padroes: "arquitetura", api: "backend", dados: "sql", "front-end": "frontend" };
/** O que não é trilha e usa o desenho de uma página. */
const OUTRO: Record<string, string> = { comportamental: "entrevistas" };

/** Trilha do tema, ou nada quando ele não pertence a nenhuma. */
export const trilhaDoTema = (tema: string) => (tema in OUTRO ? undefined : (TRILHA[tema] ?? tema));

export function assunto(nome: string) {
  const id = TRILHA[nome] ?? OUTRO[nome] ?? nome;
  if (!DESENHOS.has(id)) throw new Error(`Falta o desenho de papel public/papel/assunto/${id}.webp`);
  return `/papel/assunto/${id}.webp`;
}

/** Desenho de um item do menu: "#trilhas" e "sistemas/caminho-de-um-login" usam a última parte. */
export const desenhoDaPagina = (href: string) => assunto(href.split(/[/#]/).pop()!);
