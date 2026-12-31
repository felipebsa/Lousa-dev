/** Procura papel atravessando papel: usado pelos testes das cenas. */
import sharp from "sharp";
import { InstancedMesh, Matrix4, Mesh, type MeshLambertMaterial, type PlaneGeometry, Texture, TextureLoader, Vector3, type Group } from "three";

type Recorte = { w: number; h: number; cor: Buffer };
const recortes = new Map<Texture, Recorte & { nome: string }>();
TextureLoader.prototype.loadAsync = (async (url: string) => {
  const { data, info } = await sharp(`public${new URL(url, "http://x").pathname}`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const t = new Texture();
  recortes.set(t, { w: info.width, h: info.height, cor: data, nome: url.split("/").pop()!.replace(".webp", "") });
  return t;
}) as unknown as typeof TextureLoader.prototype.loadAsync;

interface Tri { p: Vector3[]; uv: [number, number][]; min: Vector3; max: Vector3 }
interface Peca { nome: string; tris: Tri[]; recorte?: Recorte; min: Vector3; max: Vector3 }

export function pecas(grupo: Group): Peca[] {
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
export function corte(a: Peca, b: Peca) {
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

export const resumo = (achados: string[]) => {
  const pares = new Map<string, string[]>();
  for (const a of achados) { const k = a.split(" ").slice(1, 4).join(" "); pares.set(k, [...(pares.get(k) ?? []), a]); }
  return [...pares].map(([k, v]) => `${k}: ${v.length} poses, de ${v[0]} a ${v.at(-1)}`).join("\n");
};
