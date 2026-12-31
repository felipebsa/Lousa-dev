/**
 * A raiz do Início, que desce com a rolagem e apresenta o site.
 * O tronco é desenhado uma vez só; ao rolar, só mudam `transform`s, que não pedem redesenho.
 * No mouse ela acompanha a rolagem. No toque, cada passo dispara o trecho inteiro.
 */
import { parado } from "./movimento";

type Ponto = [x: number, y: number];
const SVG = "http://www.w3.org/2000/svg";

/** Sorteio com semente: a raiz sai igual em toda visita. */
function sorteio(semente: number) {
  return () => {
    semente = (semente * 16807) % 2147483647;
    return semente / 2147483647;
  };
}

/** Polígono que afina ao longo dos pontos, com a borda irregular de papel cortado. */
function cortar(pontos: Ponto[], largura: (i: number) => number, acaso: () => number) {
  const ida: string[] = [];
  const volta: string[] = [];
  pontos.forEach(([x, y], i) => {
    const [ax, ay] = pontos[Math.max(0, i - 1)];
    const [bx, by] = pontos[Math.min(pontos.length - 1, i + 1)];
    const n = Math.hypot(bx - ax, by - ay) || 1;
    const lado = (s: number) => {
      const m = (largura(i) / 2) * (0.88 + acaso() * 0.24) * s;
      return `${(x - ((by - ay) / n) * m).toFixed(1)} ${(y + ((bx - ax) / n) * m).toFixed(1)}`;
    };
    ida.push(lado(1));
    volta.unshift(lado(-1));
  });
  return `M${[...ida, ...volta].join("L")}Z`;
}

/** Raizinha que sai de um ponto, com um galho menor no meio. */
function fio([x, y]: Ponto, angulo: number, tamanho: number, grossura: number, acaso: () => number, galho = true): string {
  const partes = 5;
  const pontos: Ponto[] = [[x, y]];
  for (let i = 1; i <= partes; i++) {
    angulo += (acaso() - 0.5) * 0.55 + (Math.PI / 2 - angulo) * 0.07;
    const [px, py] = pontos[i - 1];
    pontos.push([px + (Math.cos(angulo) * tamanho) / partes, py + (Math.sin(angulo) * tamanho) / partes]);
  }
  const d = cortar(pontos, (i) => grossura * (1 - i / (partes + 0.4)), acaso);
  return galho ? d + fio(pontos[2], angulo + (acaso() > 0.5 ? 0.7 : -0.7), tamanho * 0.5, grossura * 0.55, acaso, false) : d;
}

export function ligarPercurso() {
  const percurso = document.querySelector<HTMLElement>("[data-percurso]")!;
  const entrada = percurso.parentElement!;
  const longa = entrada.querySelector<HTMLElement>("[data-raiz-longa]")!;
  const corte = longa.querySelector<HTMLElement>(".raiz-corte")!;
  const desenho = corte.querySelector("svg")!;
  const ponta = longa.querySelector<SVGElement>(".raiz-ponta")!;
  const raiz = entrada.querySelector<HTMLElement>(".i-raiz")!;
  const passos = [...percurso.querySelectorAll<HTMLElement>("[data-passo]")];
  const toque = matchMedia("(pointer: coarse)").matches;

  let curva: Ponto[] = [];
  let encontros: number[] = [];
  /** Altura do título: no toque, é a primeira parada da raiz. */
  let titulo = 0;
  let grosso = 34;
  let fino = 13;
  let inicio = 0;
  let fim = 0;
  let frente = 0;
  let quadro = 0;
  let tamanhoVisto = "";

  /** Onde o tronco está em cada altura. */
  const xEm = (y: number) => {
    const i = Math.max(1, curva.findIndex((p) => p[1] >= y));
    const [ax, ay] = curva[i - 1];
    const [bx, by] = curva[i];
    const t = Math.min(1, Math.max(0, (y - ay) / (by - ay || 1)));
    return ax + (bx - ax) * t * t * (3 - 2 * t) + Math.sin(y / 47) * 3 + Math.sin(y / 19) * 1.4;
  };
  const larguraEm = (y: number) => grosso + ((fino - grosso) * (y - inicio)) / (fim - inicio);

  function desenhar() {
    const caixa = entrada.getBoundingClientRect();
    const tamanho = `${caixa.width}x${caixa.height}`;
    if (tamanho === tamanhoVisto) return;
    tamanhoVisto = tamanho;
    const r = raiz.getBoundingClientRect();
    const estreito = innerWidth <= 760;
    inicio = Math.round(r.top - caixa.top + r.height * 0.36);
    curva = [[r.left - caixa.left + r.width * 0.4, inicio]];
    [grosso, fino] = estreito ? [19, 9] : [34, 13];
    const h = percurso.querySelector("h2")!.getBoundingClientRect();
    titulo = h.top - caixa.top + h.height / 2;
    if (estreito) curva.push([32, titulo]);
    encontros = passos.map((passo, i) => {
      const p = passo.getBoundingClientRect();
      const y = p.top - caixa.top + p.height * (estreito ? 0.3 : 0.42);
      curva.push([estreito ? 30 + (i % 2) * 8 : caixa.width / 2 + (i % 2 ? 34 : -34), y]);
      return y;
    });
    const ultimo = passos.at(-1)!.getBoundingClientRect();
    fim = Math.round(ultimo.bottom - caixa.top - 130);
    curva.push([curva.at(-1)![0] + (estreito ? 4 : 30), fim]);

    const acaso = sorteio(7);
    const alto = fim - inicio;
    const tronco: Ponto[] = [];
    for (let y = inicio; y <= fim; y += 16) tronco.push([xEm(y), y - inicio]);
    tronco.push([xEm(fim), alto]);
    let d = cortar(tronco, (i) => larguraEm(inicio + tronco[i][1]), acaso);
    let lado = 1;
    for (let y = inicio + 60; y < fim - 90; y += estreito ? 74 : 58) {
      // Do lado da frase, na altura dela, a raiz não solta fio: nada passa por trás do texto.
      const perto = encontros.findIndex((e) => y > e - 120 && y < e + 90);
      if (!estreito && perto >= 0 && lado === (perto % 2 ? 1 : -1)) lado *= -1;
      const angulo = Math.PI / 2 - lado * (0.55 + acaso() * 0.6);
      d += fio([xEm(y), y - inicio], angulo, (estreito ? 24 : 60) + acaso() * (estreito ? 18 : 90), (5 + acaso() * 5) * (estreito ? 0.7 : 1), acaso);
      lado *= -1;
    }
    corte.style.cssText = `top:${inicio}px;height:${alto}px`;
    desenho.setAttribute("width", String(caixa.width));
    desenho.setAttribute("height", String(alto));
    desenho.innerHTML = `<path class="sombra" d="${d}"/><path d="${d}"/>`;

    longa.querySelectorAll(".raiz-galho").forEach((g) => g.remove());
    passos.forEach((passo, i) => {
      const alvo = passo.querySelector(".degrau-desenho")!.getBoundingClientRect();
      const x = xEm(encontros[i]);
      const centro = alvo.left - caixa.left + alvo.width / 2;
      const s = Math.sign(centro - x);
      const chega = centro - s * alvo.width * (estreito ? 0.36 : 0.3);
      const largo = Math.abs(chega - x) + 10;
      const pontos: Ponto[] = [];
      for (let k = 0; k <= 8; k++) pontos.push([s > 0 ? (largo * k) / 8 : largo - (largo * k) / 8, 30 + Math.sin(k / 2.2 + i) * 8 + k * 3 + (acaso() - 0.5) * 5]);
      let g = cortar(pontos, (k) => (estreito ? 11 : 17) - k * (estreito ? 0.8 : 1.3), acaso);
      for (const k of [2, 4, 5]) g += fio(pontos[k], Math.PI / 2 - s * 0.6, 44 + acaso() * 30, 6, acaso, false);
      const svg = document.createElementNS(SVG, "svg");
      svg.setAttribute("class", "raiz-galho");
      svg.setAttribute("width", String(largo));
      svg.setAttribute("height", "130");
      svg.dataset.lado = s > 0 ? "direita" : "esquerda";
      svg.style.cssText = `left:${s > 0 ? x : x - largo}px;top:${encontros[i] - 34}px`;
      svg.innerHTML = `<path class="sombra" d="${g}"/><path d="${g}"/>`;
      longa.prepend(svg);
    });
    longa.hidden = false;
  }

  function mostrar() {
    const y = Math.min(fim, Math.max(inicio, frente));
    const falta = fim - y;
    corte.style.transform = `translateY(${-falta}px)`;
    desenho.style.transform = `translateY(${falta}px)`;
    const inclina = Math.atan2(xEm(y) - xEm(y - 12), 12);
    ponta.style.transform = `translate(${xEm(y)}px, ${y - 2}px) rotate(${-inclina}rad) scale(${larguraEm(y) / 40}, ${grosso / 34})`;
    const galhos = longa.querySelectorAll<SVGElement>(".raiz-galho");
    let agora = -1;
    passos.forEach((passo, i) => {
      const visto = y >= encontros[i];
      if (visto) agora = i;
      passo.toggleAttribute("data-visto", visto);
      // Os galhos entram no começo da lista, então estão ao contrário.
      galhos[passos.length - 1 - i].toggleAttribute("data-visto", visto);
    });
    passos.forEach((passo, i) => passo.toggleAttribute("data-agora", i === agora));
  }

  /** Até onde a raiz deve ir com a página nesta altura. */
  function destino() {
    const topo = entrada.getBoundingClientRect().top;
    const total = document.documentElement.scrollHeight - innerHeight;
    // No fim da página a frente alcança o rodapé, qualquer que seja a altura da tela.
    const olho = 0.72 + 0.28 * Math.min(1, scrollY / Math.max(1, total)) ** 6;
    const y = innerHeight * olho - topo;
    if (!toque) return Math.min(fim, Math.max(inicio, y));
    const passo = encontros.filter((e) => e <= y).length;
    if (passo === 0) return y >= titulo ? titulo + 40 : inicio;
    return passo === encontros.length ? fim : encontros[passo - 1] + 40;
  }

  let de = 0;
  let para = NaN;
  let desde = 0;
  function andar(agora: number) {
    quadro = 0;
    const meta = destino();
    if (toque) {
      if (meta !== para) [de, para, desde] = [frente, meta, agora];
      const t = Math.min(1, (agora - desde) / 900);
      frente = de + (para - de) * (1 - (1 - t) ** 2);
      if (t < 1) pedir();
    } else {
      frente += (meta - frente) * 0.14;
      if (Math.abs(meta - frente) < 0.5) frente = meta;
      else pedir();
    }
    mostrar();
  }
  const pedir = () => { if (!quadro) quadro = requestAnimationFrame(andar); };
  function atualizar() {
    desenhar();
    if (parado.matches) {
      cancelAnimationFrame(quadro);
      quadro = 0;
      frente = fim;
      mostrar();
    } else pedir();
  }

  desenhar();
  frente = inicio;
  atualizar();
  addEventListener("scroll", () => { if (!parado.matches) pedir(); }, { passive: true });
  document.addEventListener("movimento", atualizar);
  new ResizeObserver(atualizar).observe(entrada);
}
