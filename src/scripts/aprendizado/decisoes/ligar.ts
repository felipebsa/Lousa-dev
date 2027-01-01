/** Liga os botões da cena da decisão. O 3D só é baixado quando a cena chega perto da tela; sem ele, os textos continuam funcionando. */
import type { montarAto } from "./palco";

const secao = document.querySelector<HTMLElement>("[data-ato]");
if (secao) {
  const opcoes = [...secao.querySelectorAll<HTMLElement>("[data-opcao-cena]")];
  const blocos = [...secao.querySelectorAll<HTMLElement>("[data-passos-de]")];
  const passos = [...secao.querySelectorAll<HTMLElement>("[data-passo-cena]")];
  let palco: Awaited<ReturnType<typeof montarAto>> | undefined;
  let qual = 0;

  const marcar = (i: number) => passos.forEach((b) => (Number(b.dataset.passoCena) === i && !b.closest("[data-fora]") ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current")));
  opcoes.forEach((b, i) => b.addEventListener("click", () => {
    const sentido = i < qual ? -1 : 1;
    const outra = i !== qual;
    qual = i;
    opcoes.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    blocos.forEach((x, k) => x.toggleAttribute("data-fora", k !== i));
    marcar(0);
    if (outra) void palco?.trocar(b.dataset.opcaoCena!, sentido);
    else palco?.ir(0);
  }));
  passos.forEach((b) => b.addEventListener("click", () => { marcar(Number(b.dataset.passoCena)); palco?.ir(Number(b.dataset.passoCena)); }));
  secao.querySelector("[data-de-novo]")!.addEventListener("click", () => { marcar(0); palco?.ir(0); });

  const perto = new IntersectionObserver(async ([e]) => {
    if (!e!.isIntersecting) return;
    perto.disconnect();
    try {
      const { montarAto } = await import("./palco");
      palco = await montarAto(secao, () => opcoes[qual]!.dataset.opcaoCena!, marcar);
    } catch (erro) {
      secao.setAttribute("data-simples", "");
      console.warn("A cena de papel não abriu:", erro);
    }
  }, { rootMargin: "600px 0px" });
  perto.observe(secao);
}
