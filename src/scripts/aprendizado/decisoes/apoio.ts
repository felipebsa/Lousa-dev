/**
 * O que as cenas das decisões têm em comum: um cartão que abre em parede e piso, e peças que ficam de pé nele.
 * Cada cena é uma função do tempo, sem memória: dá para ir direto a qualquer passo.
 */
import { Group, type Object3D, type Texture } from "three";
import { arco, deformar, folha, textura, type Folha, type Opcoes } from "../papel/pecas.ts";

/** Uma história de papel: `marcos` diz em que segundo começa cada passo do texto, e `fim` quando tudo assenta.
 * `retratos` é o instante que melhor mostra cada passo, para quem prefere os desenhos parados; sem ele, vale o fim do passo. */
export interface Ato { grupo: Group; marcos: [number, number, number]; retratos?: [number, number, number]; fim: number; pose: (t: number) => void }

export const grau = Math.PI / 180;
/** A dobra entre a parede e o piso, e quanto o piso desce para perto de quem olha. */
export const CHAO = -132;
const INCLINA = 58 * grau;
export const chaoY = (z: number) => CHAO - z / Math.tan(INCLINA);

export const entre = (a: number, b: number, t: number) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Cai acelerando e para de uma vez. */
export const queda = (a: number, b: number, t: number) => Math.min(1, Math.max(0, (t - a) / (b - a))) ** 2;
/** Chega e passa um pouco do lugar, como papel grosso. */
export const mola = (t: number) => (t <= 0 ? 0 : t > 1.5 ? 1 : 1 - Math.exp(-5.6 * t) * Math.cos(8.5 * t));
/** Vai a 1 e volta a 0 uma vez, entre `a` e `b`. */
export const pulso = (a: number, b: number, t: number) => (t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI));
/** Uma sequência de valores no tempo: `trilha(t, [0, 10], [1, 50])` sai de 10 e chega a 50 em um segundo. */
export function trilha(t: number, ...pontos: [number, number][]) {
  let v = pontos[0]![1];
  for (let i = 1; i < pontos.length; i++) v += (pontos[i]![1] - pontos[i - 1]![1]) * entre(pontos[i - 1]![0], pontos[i]![0], t);
  return v;
}

const guardadas = new Map<string, Promise<Texture>>();
/** Uma peça da pasta papel/decisao, com o tamanho do desenho e a escala dela na cena. */
export async function peca(nome: string, larga: number, alta: number, escala = 1, opcoes: Opcoes = {}): Promise<Folha> {
  if (!guardadas.has(nome)) guardadas.set(nome, textura(nome === "cartao" ? nome : `../decisao/${nome}`));
  return folha(await guardadas.get(nome)!, larga * escala, alta * escala, opcoes);
}
export const tira = (larga: number, alta: number, tinta: string, opcoes: Opcoes = {}) => peca("cartao", larga, alta, 1, { tinta, verso: tinta, ...opcoes });

export const por = (o: Object3D, x: number, y: number, z: number) => { o.position.set(x, y, z); return o; };

/** A folha de trás e o piso, na mesma dobra. */
export async function cartao(parede: string, piso: string) {
  const grupo = new Group();
  const fundo = await tira(620, 346, parede);
  const chao = await tira(620, 226, piso);
  por(fundo, 0, CHAO + 165, 0);
  const dobra = new Group();
  chao.position.y = -107;
  chao.castShadow = false;
  dobra.add(chao);
  dobra.position.y = CHAO;
  dobra.rotation.x = -INCLINA;
  grupo.add(fundo, dobra);
  return grupo;
}

/** Peça presa no piso pelo pé. `p` vai de 0, deitada para a frente, a 1, de pé. */
export function emPe(o: Object3D, alta: number, x: number, z: number) {
  const pe = new Group();
  pe.add(o);
  o.position.y = alta / 2;
  por(pe, x, chaoY(z) + 2, z);
  return Object.assign(pe, { levantar: (p: number) => { pe.rotation.x = Math.max(-3, 88 * (1 - p)) * grau; pe.visible = p > 0.01; } });
}

/** O lugar de uma peça largada no piso: `d` é a distância até a dobra e `pilha` a altura, em folhas. */
export const noPiso = (d: number, pilha = 1) => ({
  y: CHAO - d * Math.cos(INCLINA) + Math.sin(INCLINA) * 3 * pilha,
  z: d * Math.sin(INCLINA) + Math.cos(INCLINA) * 3 * pilha,
  giro: -INCLINA,
});

/** Verga a folha a partir do alto, para a frente. */
export function vergar(f: Folha, k: number) {
  deformar(f, (x, y) => { const [r, z] = arco(f.alta / 2 - y, k); return [x, f.alta / 2 - r, z]; }, `v${k.toFixed(5)}`);
}

/** Desenrola de cima para baixo: `s` é quanto já está liso. Duas folhas podem ser a mesma tira: use `desde` na de baixo. */
export function desenrolar(f: Folha, s: number, raio = 9) {
  deformar(f, (x, y) => {
    const u = f.alta / 2 - y;
    if (u <= s) return [x, f.alta / 2 - u, 0];
    const a = (u - s) / raio;
    const r = raio * Math.max(0.3, 1 - 0.03 * a);
    return [x, f.alta / 2 - s - r * Math.sin(a), raio - r * Math.cos(a)];
  }, `d${s.toFixed(2)}`);
}
/** O mesmo, da direita para a esquerda. */
export function desenrolarDeLado(f: Folha, s: number, raio = 8) {
  deformar(f, (x, y) => {
    const u = f.larga / 2 - x;
    if (u <= s) return [f.larga / 2 - u, y, 0];
    const a = (u - s) / raio;
    const r = raio * Math.max(0.3, 1 - 0.025 * a);
    return [f.larga / 2 - s - r * Math.sin(a), y, raio - r * Math.cos(a)];
  }, `l${s.toFixed(2)}`);
}

/** Um cartão com dois lados: gira em pé e mostra o verso. */
export async function doisLados(frente: string, verso: string, larga: number, alta: number, escala: number) {
  const grupo = new Group();
  const [a, b] = await Promise.all([peca(frente, larga, alta, escala), peca(verso, larga, alta, escala)]);
  b.rotation.y = Math.PI;
  b.position.z = -1.5;
  grupo.add(a, b);
  return grupo;
}
