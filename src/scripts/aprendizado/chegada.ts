/** Quem já abriu "Ver tudo" chega direto nela quando volta ao site. O desvio está no <head> do Início. */
export const CHAVE_CHEGADA = "chegada";
export function guardarChegada() {
  try {
    localStorage.setItem(CHAVE_CHEGADA, "tudo");
  } catch {
    // Sem armazenamento, a pessoa continua chegando pelo Início.
  }
}
