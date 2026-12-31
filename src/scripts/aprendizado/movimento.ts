/**
 * Se os desenhos podem se mexer. Vale a escolha da pessoa e, sem ela, o que o sistema pede.
 * O <head> do layout põe `data-mov` antes de a página aparecer; o CSS e os scripts só leem dele.
 */
export const CHAVE_MOVIMENTO = "movimento";
const raiz = document.documentElement;
export const parado = { get matches() { return raiz.dataset.mov === "nao"; } };

export function ligarMovimento() {
  const botao = document.querySelector<HTMLButtonElement>("[data-movimento]")!;
  const recado = document.querySelector<HTMLElement>("[data-recado-movimento]")!;
  const guardar = (valor: "sim" | "nao") => {
    raiz.dataset.mov = valor;
    try {
      localStorage.setItem(CHAVE_MOVIMENTO, valor);
    } catch {
      // navegador bloqueou o localStorage: vale só nesta página
    }
    mostrar();
    recado.hidden = true;
    document.dispatchEvent(new Event("movimento"));
  };
  const mostrar = () => (botao.textContent = parado.matches ? botao.dataset.ligar! : botao.dataset.desligar!);
  mostrar();
  botao.hidden = false;
  botao.addEventListener("click", () => guardar(parado.matches ? "sim" : "nao"));

  // Os desenhos estão parados porque o sistema pediu, não porque a pessoa escolheu aqui: avisa uma vez, onde há o que mover.
  let escolheu = true;
  try {
    escolheu = localStorage.getItem(CHAVE_MOVIMENTO) !== null;
  } catch {
    // sem localStorage não dá para lembrar a escolha, então não insiste
  }
  recado.hidden = escolheu || !parado.matches || !document.querySelector(".dec, .ini, .cons, .revisao, .sistema");
  recado.querySelector("[data-ligar]")!.addEventListener("click", () => guardar("sim"));
  recado.querySelector("[data-manter]")!.addEventListener("click", () => guardar("nao"));
}
