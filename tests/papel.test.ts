/** Papel não atravessa papel: percorre as poses de cada cena e procura cruzamento onde as duas peças são opacas. */
import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { DoubleSide, InstancedMesh, Matrix4, Mesh, MeshLambertMaterial, PlaneGeometry, Texture, TextureLoader, Vector3, type Group } from "three";
import * as cenas from "../src/scripts/aprendizado/papel/cenas.ts";

type Recorte = { w: number; h: number; cor: Buffer };
const recortes = new Map<Texture, Recorte & { nome: string }>();
TextureLoader.prototype.loadAsync = (async (url: string) => {
  const { data, info } = await sharp(`public${url}`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const t = new Texture();
  recortes.set(t, { w: info.width, h: info.height, cor: data, nome: url.split("/").pop()!.replace(".webp", "") });
  return t;
}) as unknown as typeof TextureLoader.prototype.loadAsync;

interface Tri { p: Vector3[]; uv: [number, number][]; min: Vector3; max: Vector3 }
interface Peca { nome: string; tris: Tri[]; recorte?: Recorte; min: Vector3; max: Vector3 }

function pecas(grupo: Group): Peca[] {
  grupo.updateMatrixWorld(true);
  const saida: Peca[] = [];
  grupo.traverseVisible((o) => {
    if (!(o instanceof Mesh)) return;
    const malha = o as Mesh<PlaneGeometry, MeshLambertMaterial>;
    const { position: pos, uv } = malha.geometry.attributes;
    const indice = malha.geometry.index!;
    const recorte = malha.material.map ? recortes.get(malha.material.map) : undefined;
    const quantas = o instanceof InstancedMesh ? o.count : 1;
    for (let q = 0; q < quantas; q++) {
      const m = new Matrix4();
      if (o instanceof InstancedMesh) o.getMatrixAt(q, m);
      m.premultiply(o.matrixWorld);
      const pontos = Array.from({ length: pos.count }, (_, i) => new Vector3().fromBufferAttribute(pos, i).applyMatrix4(m));
      const tris: Tri[] = [];
      for (let i = 0; i < indice.count; i += 3) {
        const v = [0, 1, 2].map((k) => indice.getX(i + k));
        const p = v.map((k) => pontos[k]);
        tris.push({ p, uv: v.map((k) => [uv.getX(k), uv.getY(k)]), min: p[0].clone().min(p[1]).min(p[2]), max: p[0].clone().max(p[1]).max(p[2]) });
      }
      const min = pontos.reduce((a, b) => a.min(b), pontos[0].clone());
      const max = pontos.reduce((a, b) => a.max(b), pontos[0].clone());
      saida.push({ nome: (recorte as { nome?: string } | undefined)?.nome ?? "chão", tris, recorte, min, max });
    }
  });
  return saida;
}

const longe = (a: { min: Vector3; max: Vector3 }, b: { min: Vector3; max: Vector3 }) =>
  a.min.x > b.max.x || b.min.x > a.max.x || a.min.y > b.max.y || b.min.y > a.max.y || a.min.z > b.max.z || b.min.z > a.max.z;

/** Peso de cada canto do triângulo no ponto `q`, ou nada se o ponto cai fora. */
function pesos(t: Tri, q: Vector3): [number, number, number] | undefined {
  const [a, b, c] = t.p;
  const [e, f, g] = [b.clone().sub(a), c.clone().sub(a), q.clone().sub(a)];
  const [ee, ef, ff, ge, gf] = [e.dot(e), e.dot(f), f.dot(f), g.dot(e), g.dot(f)];
  const d = ee * ff - ef * ef;
  if (d < 1e-9) return;
  const v = (ff * ge - ef * gf) / d;
  const w = (ee * gf - ef * ge) / d;
  return v < -1e-4 || w < -1e-4 || v + w > 1.0001 ? undefined : [1 - v - w, v, w];
}

function opaco(peca: Peca, t: Tri, q: Vector3) {
  const r = peca.recorte;
  const p = pesos(t, q);
  if (!p) return false;
  if (!r) return true;
  const [u, v] = [0, 1].map((k) => p.reduce((s, x, i) => s + x * t.uv[i][k], 0));
  const [x, y] = [Math.min(r.w - 1, Math.max(0, Math.floor(u * r.w))), Math.min(r.h - 1, Math.max(0, Math.floor((1 - v) * r.h)))];
  return r.cor[(y * r.w + x) * 4 + 3] > 127;
}

/** Comprimento, em pixels, da linha em que duas peças opacas se cortam. */
function corte(a: Peca, b: Peca) {
  let total = 0;
  if (longe(a, b)) return 0;
  for (const s of a.tris) for (const t of b.tris) {
    if (longe(s, t)) continue;
    const furos: Vector3[] = [];
    for (const [um, outro] of [[s, t], [t, s]]) {
      const n = outro.p[1].clone().sub(outro.p[0]).cross(outro.p[2].clone().sub(outro.p[0])).normalize();
      const d = um.p.map((p) => n.dot(p.clone().sub(outro.p[0])));
      for (let i = 0; i < 3; i++) {
        const j = (i + 1) % 3;
        if (d[i] * d[j] >= 0) continue;
        const q = um.p[i].clone().lerp(um.p[j], d[i] / (d[i] - d[j]));
        if (pesos(outro, q)) furos.push(q);
      }
    }
    if (furos.length < 2) continue;
    const [p, q] = [furos[0], furos.reduce((x, y) => (y.distanceTo(furos[0]) > x.distanceTo(furos[0]) ? y : x))];
    const n = Math.max(2, Math.ceil(p.distanceTo(q) / 4));
    let dentro = 0;
    for (let i = 0; i < n; i++) {
      const x = p.clone().lerp(q, (i + 0.5) / n);
      if (opaco(a, s, x) && opaco(b, t, x)) dentro++;
    }
    total += (p.distanceTo(q) * dentro) / n;
  }
  return total;
}

/** A terra e a raiz passam logo atrás de cada cena. */
function chao() {
  const m = new Mesh(new PlaneGeometry(3000, 3000), new MeshLambertMaterial({ side: DoubleSide }));
  m.position.z = -5;
  return m;
}

const POSES = 12;
async function percorrer(nome: "livro" | "calendario" | "codigo" | "abas" | "casa", segundos: number, mao?: (t: number, abrir: (sim: boolean) => void) => void) {
  const cena = await cenas[nome]();
  const fundo = chao();
  const achados: string[] = [];
  for (let passo = 1; passo <= segundos * POSES; passo++) {
    const t = passo / POSES;
    if ("abrir" in cena) mao?.(t, (cena as Awaited<ReturnType<typeof cenas.livro>>).abrir);
    cena.pose(t, passo);
    // O livro nasce deitado no ar, fora da terra: o chão só conta com ele de pé.
    if (nome !== "livro" || t > 1.5) cena.grupo.add(fundo);
    const lista = pecas(cena.grupo);
    for (let i = 0; i < lista.length; i++) for (let j = i + 1; j < lista.length; j++) {
      const c = corte(lista[i], lista[j]);
      if (c > 3) achados.push(`${t.toFixed(2)}s ${lista[i].nome} × ${lista[j].nome} ${Math.round(c)}px`);
    }
  }
  return achados;
}
const resumo = (achados: string[]) => {
  const pares = new Map<string, string[]>();
  for (const a of achados) { const k = a.split(" ").slice(1, 4).join(" "); pares.set(k, [...(pares.get(k) ?? []), a]); }
  return [...pares].map(([k, v]) => `${k}: ${v.length} poses, de ${v[0]} a ${v.at(-1)}`).join("\n");
};

for (const nome of ["calendario", "codigo", "abas", "casa", "livro"] as const)
  test(`papel não atravessa papel: ${nome}`, async () => {
    const achados = await percorrer(nome, 12);
    assert.equal(achados.length, 0, resumo(achados));
  });

test("papel não atravessa papel: livro abrindo e fechando com o ponteiro", async () => {
  // Abre e fecha em momentos diferentes, inclusive no meio da chegada do bilhete.
  for (const [abre, fecha] of [[0.2, 2.6], [2.4, 3], [2.8, 6], [5, 5.3], [6, 9]]) {
    const achados = await percorrer("livro", 11, (t, abrir) => abrir(t >= abre && t < fecha));
    assert.equal(achados.length, 0, `ponteiro de ${abre}s a ${fecha}s\n${resumo(achados)}`);
  }
});
