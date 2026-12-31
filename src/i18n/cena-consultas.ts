/** Textos da cena do N+1: a mesma lista, com e sem uma consulta por item. */
import type { Lang } from "./aprendizado";

interface Lado { nome: string; conta: string; porque: string }
interface Textos { apoio: string; comparar: string; lista: string; lados: Record<"com" | "sem", Lado> }

export const cenaConsultas: Record<Lang, Textos> = {
  pt: {
    apoio: "O código busca a lista e depois volta ao banco uma vez para cada item.",
    comparar: "Comparar os dois lados",
    lista: "Lista de papel recortado com cinco itens",
    lados: {
      com: { nome: "Com N+1", conta: "Cinco itens, seis consultas.", porque: "Uma para a lista e mais uma para cada item." },
      sem: { nome: "Sem N+1", conta: "Cinco itens, duas consultas.", porque: "Uma para a lista e outra para todos os itens de uma vez. No SQLAlchemy, é o selectinload." },
    },
  },
  en: {
    apoio: "The code fetches the list, then goes back to the database once for each item.",
    comparar: "Compare both sides",
    lista: "Cut-paper list with five items",
    lados: {
      com: { nome: "With N+1", conta: "Five items, six queries.", porque: "One for the list and one more for each item." },
      sem: { nome: "Without N+1", conta: "Five items, two queries.", porque: "One for the list and one for all the items at once. In SQLAlchemy, that is selectinload." },
    },
  },
};
