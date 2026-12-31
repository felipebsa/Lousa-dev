/** Textos da cena "contratos simultâneos": quatro passos curtos antes das perguntas, e a explicação de "trava". */
import type { Lang } from "./aprendizado";

export interface Frase { antes: string; termo?: string; depois?: string; apoio: string }
interface Textos {
  imovel: string; passos: [string, string, string, string]; navegacao: string; frases: [Frase, Frase, Frase, Frase];
  avancar: string; palpite: string; um: string; dois: string; comTrava: string; deNovo: string; perguntas: string;
  explica: { rotulo: string; fechar: string; titulo: string; curta: string; aprofundar: string; menos: string; partes: [string, string][]; microaulas: string };
}

export const cenaContratos: Record<Lang, Textos> = {
  pt: {
    imovel: "Sobrado de papel recortado",
    navegacao: "Passos da cena",
    passos: ["Pedidos", "Palpite", "Sem trava", "Com trava"],
    frases: [
      { antes: "Dois pedidos, um imóvel.", apoio: "Eles chegam no mesmo instante." },
      { antes: "Quantos contratos ficam?", apoio: "Dê seu palpite antes de ver." },
      { antes: "Sem ", termo: "trava", depois: ", dois contratos.", apoio: "Os dois pedidos viram o imóvel livre." },
      { antes: "Com ", termo: "trava", depois: ", um contrato.", apoio: "O segundo espera e vê que já foi alugado." },
    ],
    avancar: "Avançar", palpite: "Seu palpite", um: "Um contrato", dois: "Dois contratos", comTrava: "Ver com trava", deNovo: "Ver de novo", perguntas: "Ir para as perguntas",
    explica: {
      rotulo: "Explicação", fechar: "Fechar a explicação", titulo: "Trava",
      curta: "Um pedido de cada vez. O segundo espera o primeiro terminar.",
      aprofundar: "Aprofundar", menos: "Ver menos", microaulas: "Microaulas",
      partes: [
        ["Sem trava", "Os dois pedidos olham ao mesmo tempo, veem o imóvel livre e gravam. Aconteceu quando rodamos o código do Nidaris sem as travas."],
        ["Com trava", "O primeiro pedido segura o imóvel. O segundo só olha depois, e vê que já foi alugado."],
        ["Quando não usar", "Se cada pedido é de um imóvel diferente, ninguém precisa esperar."],
      ],
    },
  },
  en: {
    imovel: "Cut-paper townhouse",
    navegacao: "Scene steps",
    passos: ["Requests", "Guess", "No lock", "With lock"],
    frases: [
      { antes: "Two requests, one property.", apoio: "They arrive at the same instant." },
      { antes: "How many contracts?", apoio: "Take a guess before you look." },
      { antes: "No ", termo: "lock", depois: ", two contracts.", apoio: "Both requests saw the property as free." },
      { antes: "With a ", termo: "lock", depois: ", one contract.", apoio: "The second one waits and sees it is already rented." },
    ],
    avancar: "Next", palpite: "Your guess", um: "One contract", dois: "Two contracts", comTrava: "See it with a lock", deNovo: "Watch again", perguntas: "Go to the questions",
    explica: {
      rotulo: "Explanation", fechar: "Close the explanation", titulo: "Lock",
      curta: "One request at a time. The second waits for the first to finish.",
      aprofundar: "Go deeper", menos: "Show less", microaulas: "Short lessons",
      partes: [
        ["No lock", "Both requests look at the same time, see the property as free and write. It happened when we ran the Nidaris code without its locks."],
        ["With a lock", "The first request holds the property. The second only looks afterwards, and sees it is already rented."],
        ["When not to use it", "If each request is for a different property, nobody has to wait."],
      ],
    },
  },
};
