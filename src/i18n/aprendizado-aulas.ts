/** Textos de "Ver tudo", a segunda página inicial. */
import type { Lang } from "./aprendizado";

/** Singular e plural de cada filtro, na ordem em que aparecem. */
type Tipos = Record<"aula" | "conceito" | "pergunta" | "trade-off" | "algoritmo" | "codigo" | "sistema" | "projeto" | "stack" | "carreira" | "pagina", [string, string]>;

export const uiAulas = {
  pt: {
    verTudo: "Ver tudo",
    titulo: "Tudo o que tem aqui",
    resumo: "Escolha um assunto ou procure pelo nome.",
    descricao: "Todas as aulas, conceitos, perguntas, trade-offs, stacks e projetos da Lousa Dev em uma página.",
    busca: "Buscar em tudo",
    mostrar: "Mostrar",
    assuntos: "Assuntos",
    tudo: "Tudo",
    paginas: "Páginas do site",
    stacks: "Stacks e linguagens",
    sistemas: "Sistemas, projetos e código",
    carreira: "Carreira e entrevista",
    abrir: "Ver os {n} de {nome}",
    nada: "Não há nada desse tipo aqui.",
    tipos: {
      aula: ["aula", "aulas"], conceito: ["conceito", "conceitos"], pergunta: ["pergunta", "perguntas"], "trade-off": ["trade-off", "trade-offs"],
      algoritmo: ["algoritmo", "algoritmos"], codigo: ["código para revisar", "códigos para revisar"], sistema: ["sistema real", "sistemas reais"], projeto: ["projeto", "projetos"],
      stack: ["stack", "stacks"], carreira: ["carreira", "carreiras"], pagina: ["página", "páginas"],
    },
  },
  en: {
    verTudo: "See all",
    titulo: "Everything in here",
    resumo: "Pick a subject or search by name.",
    descricao: "Every lesson, concept, question, trade-off, stack and project in Lousa Dev on one page.",
    busca: "Search everything",
    mostrar: "Show",
    assuntos: "Subjects",
    tudo: "Everything",
    paginas: "Site pages",
    stacks: "Stacks and languages",
    sistemas: "Systems, projects and code",
    carreira: "Career and interviews",
    abrir: "See all {n} in {nome}",
    nada: "There is nothing of this kind here.",
    tipos: {
      aula: ["lesson", "lessons"], conceito: ["concept", "concepts"], pergunta: ["question", "questions"], "trade-off": ["trade-off", "trade-offs"],
      algoritmo: ["algorithm", "algorithms"], codigo: ["code to review", "code reviews"], sistema: ["real system", "real systems"], projeto: ["project", "projects"],
      stack: ["stack", "stacks"], carreira: ["career", "careers"], pagina: ["page", "pages"],
    },
  },
} satisfies Record<Lang, { tipos: Tipos } & Record<string, unknown>>;
