/** Explicação de um termo escrita para uma página: vale mais que a do conceito, porque fala do que está na tela. */
export interface Nota {
  titulo: string;
  nomes: string[];
  curta: string;
  partes: [titulo: string, texto: string][];
  /** O conceito de que ela fala. Se um exercício cobra esse conceito, Aprofundar espera a tentativa. */
  conceito: string;
  /** Chaves de microaulas, como "trade-off:onde-garantir-uma-regra". */
  aulas: string[];
}
