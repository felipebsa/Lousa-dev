/** Passos da cena de papel e a explicação que abre ao lado do termo marcado. O desenho de cada passo está no CSS. */
const cena = document.querySelector<HTMLElement>("[data-cena]")!;
const abas = cena.querySelectorAll<HTMLElement>(".dec-abas [data-ir]");
const painel = cena.querySelector<HTMLElement>(".explica")!;
const texto = painel.querySelector<HTMLElement>(".explica-texto")!;
const termos = cena.querySelectorAll<HTMLButtonElement>("[data-termo]");
let origem: HTMLElement | undefined;

function abrir(nivel: "" | "rapido" | "fundo") {
  painel.dataset.nivel = nivel;
  termos.forEach((t) => t.setAttribute("aria-expanded", String(nivel !== "")));
  if (nivel) {
    texto.scrollTop = 0;
    texto.focus({ preventScroll: true });
  }
}
function fechar(devolver: boolean) {
  if (!painel.dataset.nivel) return;
  abrir("");
  if (devolver) origem?.focus({ preventScroll: true });
}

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

termos.forEach((t) => t.addEventListener("click", () => {
  origem = t;
  if (painel.dataset.nivel) fechar(true);
  else abrir("rapido");
}));
painel.querySelectorAll<HTMLElement>("[data-nivel-para]").forEach((b) => b.addEventListener("click", () => abrir(b.dataset.nivelPara as "rapido" | "fundo")));
painel.querySelector("[data-fechar]")!.addEventListener("click", () => fechar(true));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") fechar(true);
});
document.addEventListener("click", (e) => {
  if (!(e.target as Element).closest(".explica, [data-termo]")) fechar(false);
});

export {};
