/** As cenas do Início. Cada uma recebe o tempo desde que apareceu, já em 12 poses por segundo, como stop-motion. */
import { Color, Group, InstancedMesh, MeshLambertMaterial, Object3D, PlaneGeometry, DoubleSide } from "three";
import { arco, deformar, folha, textura } from "./pecas.ts";
import { brisa, tremor } from "./ritmo.ts";

export interface Cena { grupo: Group; pose: (t: number, passo: number) => void }

/** Sorteio fixo por peça, para nada ficar alinhado como em planilha. */
const acaso = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
/** Põe a peça no lugar, com o tremor da vez dela. A intensidade fica em ritmo.ts. */
const treme = (o: Object3D, vaga: number, passo: number, x: number, y: number, giro: number) => {
  const [dx, dy, dg] = tremor(vaga, passo);
  o.position.x = x + dx;
  o.position.y = y + dy;
  o.rotation.z = giro + dg;
};
const entre = (a: number, b: number, t: number) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Chega e passa um pouco do lugar, como papel grosso. */
const mola = (t: number) => (t <= 0 ? 0 : t > 2.2 ? 1 : 1 - Math.exp(-5.2 * t) * Math.cos(8.5 * t));
const grau = Math.PI / 180;
/** Chega de vez quando falta quase nada, para a cena poder descansar. */
const perto = (v: number, alvo: number) => (Math.abs(v - alvo) < 0.004 ? alvo : v);

/** Herói: o livro (sessão) e o bilhete (token). A capa abre pela lombada e o papel verga. */
export async function livro(): Promise<Cena & { abrir: (sim: boolean) => void }> {
  const [tm, tc, tb] = await Promise.all(["miolo", "capa", "bilhete"].map((n) => textura(n)));
  const grupo = new Group();
  const [L, A] = [292, 369];
  const miolo = folha(tm, L, A);
  const capa = folha(tc, L, A, { colunas: 18, verso: "#7a5838" });
  const bilhete = folha(tb, 300, 181, { colunas: 18, linhas: 1, verso: "#a9835a" });
  const lombada = new Group();
  lombada.position.set(-L / 2 + 24, 0, 5);
  lombada.add(capa);
  const corpo = new Group();
  corpo.add(miolo, lombada);
  grupo.add(corpo, bilhete);
  let quer = false;
  let aberta = 0;
  let desliza = 0;
  let chegou = NaN;
  let antes = 0;
  return {
    grupo,
    abrir: (sim) => (quer = sim),
    pose(t, passo) {
      const pulou = t - antes > 1;
      if (t < antes) [chegou, aberta, desliza] = [NaN, 0, 0];
      antes = t;
      const deitado = 1 - mola(t - 0.1);
      corpo.rotation.x = -78 * grau * deitado;
      corpo.position.z = Math.abs(deitado) * 60;
      treme(corpo, 0, passo, 0, 0, 3 * grau);
      // Um de cada vez: o bilhete levanta, a capa abre por baixo dele, e ele só pousa com ela fechada.
      const livre = Number.isNaN(chegou) || desliza > 0.93;
      aberta = perto(aberta + ((quer && livre ? 1 : 0) - aberta) * 0.32, quer && livre ? 1 : 0);
      const mostra = entre(0.7, 1.3, t) * (1 - entre(1.8, 2.5, t));
      const fora = quer || aberta > 0.06 ? 1 : 0;
      desliza = perto(desliza + (fora - desliza) * 0.42, fora);
      if (Number.isNaN(chegou) && t > 2.5 && aberta < 0.06) chegou = pulou ? 0 : t;
      const vento = brisa(t, 6);
      const giro = (3 + vento * 5 + Math.max(mostra * 50, aberta * 42)) * grau;
      const k = 0.0009 + 0.0022 * mostra * Math.sin(t * 5) * 0.5 + 0.0009 * vento + aberta * 0.0005;
      deformar(capa, (x, y) => {
        const u = Math.max(0, x + L / 2 - 24);
        const [r, z] = arco(u, k);
        const lombo = Math.min(0, x + L / 2 - 24);
        return [lombo + r * Math.cos(giro) - z * Math.sin(giro), y, r * Math.sin(giro) + z * Math.cos(giro)];
      }, `${giro} ${k}`);
      const vem = Number.isNaN(chegou) ? 1 : 1 - mola(t - chegou);
      bilhete.visible = vem < 1;
      treme(bilhete, 3, passo, 98 + vem * 330 - desliza * 40, -52 + vem * 90 - desliza * 40, (-7 - vem * 40) * grau);
      bilhete.position.z = 88 + Math.abs(vem) * 90 + desliza * 165;
      const pega = 0.0022 + 0.0016 * brisa(t, 9) + Math.abs(vem) * 0.006;
      deformar(bilhete, (x, y) => { const [r, z] = arco(x + 150, pega); return [r - 150, y + z * 0.06, z]; }, `${pega}`);
    },
  };
}

/** 31/12/2026 é arrancado do bloco e aparece 1/1/2027. */
export async function calendario(): Promise<Cena> {
  const [tt, t31, t01] = await Promise.all(["tabua", "dia-31", "dia-01"].map((n) => textura(n)));
  const grupo = new Group();
  const tabua = folha(tt, 352, 458);
  const [L, A] = [286, 346];
  const amanha = folha(t01, L, A, { linhas: 14 });
  const hoje = folha(t31, L, A, { linhas: 26, verso: "#e6d9b2" });
  amanha.position.set(0, -14, 8);
  grupo.add(tabua, amanha, hoje);
  return {
    grupo,
    pose(t, passo) {
      const chega = 1 - mola(t);
      grupo.rotation.x = 70 * grau * chega;
      treme(tabua, 1, passo, 0, 0, -2 * grau);
      grupo.rotation.z = chega * 0.1;
      // Levanta por baixo, dobra e solta em cima.
      const levanta = entre(1.1, 2.5, t);
      const solta = Math.max(0, t - 2.35);
      const k = 0.0007 + levanta * 0.0088;
      const giro = -levanta * 0.55;
      deformar(hoje, (x, y) => {
        const u = A / 2 - y;
        const [r, z] = arco(u, k * (1 + (x / L) * 0.5 * levanta));
        return [x, A / 2 - (r * Math.cos(giro) + z * Math.sin(giro)), z * Math.cos(giro) - r * Math.sin(giro) * 0.9];
      }, `${levanta}`);
      // Puxada com a mão, para cima e para fora: assim nunca passa por trás da frase.
      const puxa = solta * solta;
      if (solta < 1.4) hoje.position.set(-14 + puxa * 520, -14 + solta * 70 + puxa * 130, 14 + solta * 120);
      hoje.rotation.z = -2 * grau - Math.min(1.4, solta) * 0.75;
      hoje.visible = solta < 1.4;
      hoje.receiveShadow = levanta === 0;
      const sopra = 0.0006 + 0.0016 * brisa(t, 5);
      amanha.rotation.z = -2 * grau;
      deformar(amanha, (x, y) => { const [r, z] = arco(A / 2 - y, sopra); return [x, A / 2 - r, z]; }, `${sopra}`);
    },
  };
}

/** Um rolo de papel com código, que desenrola sem parar de chegar, e uma nota com a pergunta. */
export async function codigo(): Promise<Cena> {
  const [tc, tn] = await Promise.all(["codigo", "nota"].map((n) => textura(n)));
  const grupo = new Group();
  const [L, A] = [262, 800];
  const tira = folha(tc, L, A, { linhas: 150, verso: "#d9caa0" });
  const nota = folha(tn, 122, 122, { linhas: 12, verso: "#c98d4c" });
  grupo.add(tira, nota);
  return {
    grupo,
    pose(t, passo) {
      const chega = mola(t);
      const s = 90 + 330 * entre(0.2, 2.4, t) + 12 * brisa(t, 6);
      // O que ainda não desenrolou dá voltas num rolo que afina.
      const sobra = A - s;
      const raio = 15 + sobra * 0.028;
      const sopro = brisa(t, 6);
      const corre = sopro ? t * 3 : 0;
      deformar(tira, (x, y) => {
        const u = A / 2 - y;
        const onda = 5 + (Math.sin(u * 0.012 + 0.6) * 4 + Math.sin(u * 0.02 - corre) * 6 * sopro) * Math.min(1, u / 160);
        if (u <= s) return [x, 214 - u, onda + entre(s - 130, s, u) * 10];
        const a = (u - s) / raio;
        const r = raio * (1 - 0.055 * a);
        return [x, 214 - s - r * Math.sin(a), onda + 10 + raio - r * Math.cos(a)];
      }, `${s} ${corre}`);
      treme(tira, 2, passo, -26, (1 - chega) * 160, 2 * grau);
      const cola = 1 - mola(t - 2.5);
      treme(nota, 6, passo, 96 + cola * 30, 46 + cola * 330, (-8 - cola * 50) * grau);
      nota.visible = t > 2.5;
      nota.position.z = 34 + Math.abs(cola) * 110;
      const k = 0.005 + 0.004 * brisa(t, 9) + Math.abs(cola) * 0.01;
      deformar(nota, (x, y) => { const [r, z] = arco(61 - y, k); return [x, 61 - r, z]; }, `${k}`);
    },
  };
}

/** Cem abas de papel: 48 viram para um lado, 7 para o outro. São os números da pesquisa, um papel por ponto. */
export async function abas(): Promise<Cena> {
  const ta = await textura("aba");
  const grupo = new Group();
  const material = new MeshLambertMaterial({ map: ta, alphaTest: 0.5, alphaToCoverage: true, side: DoubleSide });
  const malha = new InstancedMesh(new PlaneGeometry(38, 38), material, 100);
  malha.castShadow = malha.receiveShadow = true;
  malha.frustumCulled = false;
  grupo.add(malha);
  const [neutra, confere, confia] = ["#8f8658", "#eaa04e", "#fbf0cf"].map((c) => new Color(c));
  const o = new Object3D();
  let quieta = false;
  return {
    grupo,
    pose(t) {
      // Depois que todas viraram, só a brisa passa por elas; entre uma e outra não há o que refazer.
      const descansa = t > 5 && !brisa(t, 6) && !brisa(t, 7);
      if (descansa && quieta) return;
      quieta = descansa;
      for (let i = 0; i < 100; i++) {
        const [c, l] = [i % 10, Math.floor(i / 10)];
        const entra = mola(t - (c + l) * 0.045);
        const vira = i < 55 ? entre(0, 0.42, t - (i < 48 ? 1 + i * 0.03 : 2.9 + (i - 48) * 0.12)) : 0;
        const vento = descansa ? 0 : brisa(t, 6 + (c + l) * 0.055) * 0.42;
        o.position.set((c - 4.5) * 42 + acaso(i) * 1.5, (4.5 - l) * 42 + acaso(i + 50) * 1.5, 10 + Math.sin(vira * Math.PI) * 26 + Math.abs(1 - entra) * 90);
        o.rotation.set((1 - entra) * 1.2 + vento * 0.6, vira * Math.PI + vento, acaso(i + 9) * 0.05);
        o.scale.setScalar(Math.max(0.001, Math.min(1, entra * 1.4)));
        o.updateMatrix();
        malha.setMatrixAt(i, o.matrix);
        malha.setColorAt(i, vira < 0.5 ? neutra : i < 48 ? confere : confia);
      }
      malha.instanceMatrix.needsUpdate = true;
      malha.instanceColor!.needsUpdate = true;
    },
  };
}

/** Livro pop-up: o cartão abre e o sobrado se levanta da dobra. As chaves chegam e o cadeado cai. */
export async function casa(): Promise<Cena> {
  const [tt, tc, ta, tb, tl] = await Promise.all(["cartao", "casa", "chave-a", "chave-b", "cadeado"].map((n) => textura(n)));
  const grupo = new Group();
  const [L, A] = [430, 319];
  const fundo = folha(tt, L, A, { tinta: "#7d793f", verso: "#5a562c" });
  const chao = folha(tt, L, A * 0.62, { tinta: "#cfae7c", verso: "#a9835a" });
  const dobraFundo = new Group();
  const dobraChao = new Group();
  dobraFundo.position.y = dobraChao.position.y = -96;
  fundo.position.y = A / 2 - 12;
  chao.position.y = -A * 0.31;
  dobraFundo.add(fundo);
  dobraChao.add(chao);
  chao.castShadow = false;
  const sobrado = folha(tc, 318, 318);
  const base = new Group();
  base.add(sobrado);
  sobrado.position.y = 150;
  const a = folha(ta, 158, 75);
  const b = folha(tb, 158, 75);
  const cadeado = folha(tl, 82, 96);
  grupo.add(dobraFundo, dobraChao, base, a, b, cadeado);
  return {
    grupo,
    pose(t, passo) {
      const abre = mola(t * 0.8);
      dobraFundo.rotation.x = 86 * grau * Math.abs(1 - abre);
      const piso = (52 + 34 * (1 - abre)) * grau;
      dobraChao.rotation.x = -piso;
      const sobe = mola((t - 0.45) * 0.85);
      // O pé da casa fica preso no piso, então desce junto quando ele abre.
      treme(base, 0, passo, 0, -86 - 46 / Math.tan(piso), 0);
      base.position.z = 46;
      base.rotation.x = Math.max(-5, 88 * (1 - sobe)) * grau;
      const balanca = brisa(t, 5);
      const va = 1 - mola(t - 1.3);
      const vb = 1 - mola(t - 1.6);
      treme(a, 2, passo, -146 - va * 40, 10 + va * 330 + Math.sin(t * 3) * 7 * balanca, (6 + Math.sin(t * 3) * 7 * balanca + va * 60) * grau);
      treme(b, 4, passo, 150 + vb * 40, -28 + vb * 330 + Math.sin(t * 3.3 + 1) * 7 * balanca, (-8 + Math.sin(t * 3.3) * 7 * balanca - vb * 60) * grau);
      a.position.z = b.position.z = 96;
      a.visible = t > 1.3;
      b.visible = t > 1.6;
      b.scale.x = -1;
      const cai = mola(t - 2.4);
      treme(cadeado, 6, passo, 4, -96 + Math.abs(1 - cai) * 260, (1 - cai) * 0.8 + Math.sin(t * 3.1) * 0.07 * balanca);
      cadeado.position.z = 92;
      cadeado.visible = t > 2.35;
    },
  };
}
