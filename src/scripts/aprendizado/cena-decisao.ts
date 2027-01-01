/** Passos da cena de papel. O desenho de cada passo está no CSS; o termo marcado abre a explicação de explicacao.ts. */
import { fechar } from "./explicacao";

const cena = document.querySelector<HTMLElement>("[data-cena]")!;
const abas = cena.querySelectorAll<HTMLElement>(".dec-abas [data-ir]");

cena.addEventListener("click", (e) => {
  const botao = (e.target as Element).closest<HTMLElement>("[data-ir]");
  if (!botao) return;
  const passo = botao.dataset.ir!;
  fechar(false);
  cena.dataset.passo = passo;
  abas.forEach((a) => (a.dataset.ir === passo ? a.setAttribute("aria-current", "step") : a.removeAttribute("aria-current")));
  // O botão tocado some com o passo dele: o foco segue para a ação seguinte.
  if (botao.closest(".dec-acoes")) cena.querySelector<HTMLElement>(`.dec-acoes [data-em="${passo}"] :is(a, button:not(.quieto))`)!.focus({ preventScroll: true });
});
