/** Textos da página com todas as aulas em quadradinhos. */
import type { Lang } from "./aprendizado";

export const uiAulas = {
  pt: {
    titulo: "Todas as aulas",
    resumo: "Cada quadradinho abre uma aula. Escolha um assunto ou procure pelo nome.",
    mostrar: "Mostrar",
    algoritmos: "Algoritmos",
    assunto: "Assunto",
    todos: "Todos os assuntos",
    fora: "Outros",
    um: "1 quadradinho",
    varios: "{n} quadradinhos",
    nada: "Não há nada desse tipo nesse assunto.",
    limpar: "Mostrar todas as aulas",
  },
  en: {
    titulo: "All lessons",
    resumo: "Each square opens a lesson. Pick a subject or search by name.",
    mostrar: "Show",
    algoritmos: "Algorithms",
    assunto: "Subject",
    todos: "All subjects",
    fora: "Other",
    um: "1 square",
    varios: "{n} squares",
    nada: "There is nothing of this kind in this subject.",
    limpar: "Show all lessons",
  },
} satisfies Record<Lang, unknown>;
