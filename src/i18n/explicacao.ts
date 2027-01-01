/** Textos fixos da explicação ao lado e do que ela guarda em Revisar. */
import type { Lang } from "./aprendizado";

export interface TextosExplicacao {
  rotulo: string; fechar: string; abriu: string; carregando: string; erro: string; aprofundar: string; menos: string; microaulas: string; sobre: string;
  salvar: string; salva: string; termos: string; semTitulo: string; talvez: string;
  copiar: string; copiada: string; manual: string; pedido: string; contexto: string; segura: string; entrega: string; voltar: string;
}

export const explicacao: Record<Lang, TextosExplicacao> = {
  pt: {
    rotulo: "Explicação", fechar: "Fechar a explicação", abriu: "Explicação aberta: {t}. Tab entra nela, Esc fecha.",
    carregando: "Abrindo…", erro: "O texto não carregou. Confira a conexão ou abra a microaula.",
    aprofundar: "Aprofundar", menos: "Ver menos", microaulas: "Microaulas", sobre: "Ver mais sobre isso",
    salvar: "Salvar para depois", salva: "Salva em Revisar",
    termos: "Neste trecho", semTitulo: "Este trecho ainda não tem explicação", talvez: "Talvez ajude",
    copiar: "Copiar pergunta para a IA", copiada: "Pergunta copiada", manual: "Não deu para copiar sozinho. Copie daqui:",
    pedido: "Estou estudando “{pagina}”. Explique este trecho de forma curta e direta: “{trecho}”.", contexto: "Ele aparece em: “{contexto}”.",
    segura: "Aprofundar e as microaulas abrem depois da sua tentativa.",
    entrega: "Esta explicação entrega a resposta. Ela abre depois da sua tentativa.",
    voltar: "Voltar para {t}",
  },
  en: {
    rotulo: "Explanation", fechar: "Close the explanation", abriu: "Explanation open: {t}. Tab enters it, Esc closes it.",
    carregando: "Opening…", erro: "The text did not load. Check your connection or open the short lesson.",
    aprofundar: "Go deeper", menos: "Show less", microaulas: "Short lessons", sobre: "More on this",
    salvar: "Save for later", salva: "Saved in Review",
    termos: "In this passage", semTitulo: "This passage has no explanation yet", talvez: "This may help",
    copiar: "Copy a question for your AI", copiada: "Question copied", manual: "Could not copy on its own. Copy it from here:",
    pedido: "I am studying “{pagina}”. Explain this passage briefly and directly: “{trecho}”.", contexto: "It appears in: “{contexto}”.",
    segura: "Going deeper and the short lessons open after you try.",
    entrega: "This explanation gives the answer away. It opens after you try.",
    voltar: "Back to {t}",
  },
};

export const guardados = {
  pt: { titulo: "Você guardou", tirar: "Tirar", trechos: "Trechos sem explicação", trechosTexto: "O que você selecionou e ainda não tem explicação no site.", copiar: "Copiar a lista", copiada: "Lista copiada.", naoCopiou: "Não deu para copiar.", limpar: "Limpar a lista" },
  en: { titulo: "You saved", tirar: "Remove", trechos: "Passages without an explanation", trechosTexto: "What you selected that the site does not explain yet.", copiar: "Copy the list", copiada: "List copied.", naoCopiou: "Could not copy.", limpar: "Clear the list" },
} satisfies Record<Lang, Record<string, string>>;
