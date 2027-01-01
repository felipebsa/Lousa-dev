/** As cenas do Início. Cada uma recebe o tempo desde que apareceu, já em 12 poses por segundo, como stop-motion. */
import { Color, Group, InstancedMesh, MeshLambertMaterial, Object3D, PlaneGeometry, DoubleSide } from "three";
import { arco, deformar, folha, textura, type Folha } from "./pecas.ts";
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

/**
 * Herói: o livro que nasce da raiz. Tem volume de verdade: lombada, maço de folhas e uma capa em três camadas,
 * com uma janela recortada. A capa abre, as folhas abrem em leque atrás dela e a fita balança.
 */
export async function livro(): Promise<Cena & { abrir: (sim: boolean) => void }> {
  const [tCapa, tFrente, tArvore, tLombo, tContra, tPagina, tMiolo, tFita] = await Promise.all(
    ["capa", "capa-frente", "capa-arvore", "lombo", "contracapa", "pagina", "miolo", "fita"].map((n) => textura(n)));
  const grupo = new Group();
  const [L, A, FUNDO] = [292, 369, 46];
  /** A lombada fica a 12 do lado esquerdo: o resto da folha, até lá, não gira. */
  const DOBRA = L / 2 - 26;
  const conjunto = new Group();
  const corpo = new Group();
  conjunto.add(corpo);
  grupo.add(conjunto);

  const contra = folha(tContra, L, A);
  const lombo = folha(tLombo, 66, A, { colunas: 10, verso: "#46301d" });
  const maco = Array.from({ length: 6 }, (_, i) => {
    const f = folha(i === 5 ? tMiolo : tPagina, L, A);
    f.position.set(acaso(i) * 1.6, acaso(i + 7) * 1.2, 5 + i * 4.4);
    return f;
  });
  corpo.add(contra, lombo, ...maco);
  // A lombada faz meia volta, da contracapa até a capa.
  deformar(lombo, (x, y) => { const a = Math.min(1, Math.max(0, (x + 25) / 50)) * Math.PI; return [-L / 2 + 23 - Math.sin(a) * 15, y, FUNDO / 2 - Math.cos(a) * (FUNDO / 2 - 1)]; });

  const soltas = [0, 1, 2].map(() => folha(tPagina, L, A, { colunas: 14, verso: "#efe3bd" }));
  const camadas = [tCapa, tFrente, tArvore].map((t) => folha(t, L, A, { colunas: 18, verso: "#7a5838" }));
  corpo.add(...soltas, ...camadas);
  const fita = folha(tFita, 46, 115, { linhas: 12, verso: "#c77c34" });
  corpo.add(fita);

  /** Gira uma folha em volta da lombada; `alto` é quanto ela fica acima da capa. */
  const virar = (f: Folha, giro: number, k: number, alto: number) => deformar(f, (x, y) => {
    const u = Math.max(0, x + DOBRA);
    const [r, z] = arco(u, k);
    // A camada de cima acompanha a curva pela normal, então nunca encosta na de baixo.
    const [nx, nz] = [-Math.sin(k * u) * alto, Math.cos(k * u) * alto];
    const [px, pz] = [r + nx, z + nz];
    return [-DOBRA + Math.min(0, x + DOBRA) + px * Math.cos(giro) - pz * Math.sin(giro), y, px * Math.sin(giro) + pz * Math.cos(giro)];
  }, `${giro} ${k} ${alto}`);

  let quer = false;
  let aberta = 0;
  let antes = 0;
  return {
    grupo,
    abrir: (sim) => (quer = sim),
    pose(t, passo) {
      if (t < antes) aberta = 0;
      antes = t;
      // Levanta do chão pela base, como a página de um livro pop-up.
      const tomba = 84 * grau * (1 - mola(t - 0.1));
      conjunto.rotation.x = -tomba;
            treme(corpo, 0, passo, 0, 0, 1.5 * grau);
      // De três quartos, para a lombada aparecer; ao abrir, vira um pouco mais para a frente.
      aberta = perto(aberta + ((quer ? 1 : 0) - aberta) * 0.3, quer ? 1 : 0);
      const mostra = entre(0.8, 1.5, t) * (1 - entre(2.3, 3.2, t));
      const abre = Math.max(mostra, aberta);
      corpo.rotation.y = (20 - abre * 13) * grau;
      conjunto.position.set(0, -6 + (A / 2) * (Math.cos(tomba) - 1), 54 - abre * 30 - (A / 2) * Math.sin(tomba));
      // Com o livro de pé e fechado ninguém vê o miolo: não vale desenhar.
      const miolo = t < 1.5 || abre > 0;
      for (const f of [contra, ...maco, ...soltas]) f.visible = miolo;
      const vento = brisa(t, 7);
      const giro = (1.5 + vento * 5 + abre * 46) * grau;
      const k = 0.0002 + 0.0009 * vento + abre * 0.0006;
      camadas.forEach((c, i) => { c.position.z = FUNDO; virar(c, giro, k, i * 5); });
      soltas.forEach((f, i) => {
        // Cada folha para um pouco antes da que está na frente.
        const parte = [0.3, 0.55, 0.78][i];
        f.position.z = 33 + i * 4;
        virar(f, (giro - 1.5 * grau) * parte, k * parte, 0);
      });
      fita.position.set(78, -A / 2 - 24, 29);
      const balanca = brisa(t, 4) * Math.sin(t * 3) * 0.012;
      deformar(fita, (x, y) => { const u = 57.5 - y; const solta = Math.max(0, u - 38); return [x + solta * balanca * 7, y, solta * 0.1 + Math.sin(solta * 0.05) * 3]; }, `${balanca}`);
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
