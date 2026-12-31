/** Papel de verdade na cena: folha que dobra, enrola e faz sombra. Uma unidade é um pixel da página. */
import {
  BufferGeometry, Color, DataTexture, DataUtils, DoubleSide, HalfFloatType, LinearFilter, RedFormat, Float32BufferAttribute, Mesh, MeshDepthMaterial, MeshLambertMaterial,
  PlaneGeometry, RGBADepthPacking, MirroredRepeatWrapping, SRGBColorSpace, TextureLoader, type Texture,
} from "three";

const carregador = new TextureLoader();
// As mesmas imagens já podem estar na página como peça parada: sem isto o navegador baixa duas vezes.
carregador.setCrossOrigin(undefined as unknown as string);
export async function textura(nome: string): Promise<Texture> {
  const t = await carregador.loadAsync(`/papel/vivo/${nome}.webp`);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** O mapa de nascimento da raiz vem em 12 bits, repartido entre vermelho e verde, para a ponta crescer sem degrau. */
export async function nascimento(nome: string): Promise<Texture> {
  const imagem = await createImageBitmap(await (await fetch(`/papel/vivo/${nome}.webp`)).blob(), { colorSpaceConversion: "none" });
  const { width: w, height: h } = imagem;
  const tela = new OffscreenCanvas(w, h).getContext("2d")!;
  tela.drawImage(imagem, 0, 0);
  const cor = tela.getImageData(0, 0, w, h).data;
  const dados = new Uint16Array(w * h);
  // A textura começa por baixo; a imagem, por cima.
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = ((h - 1 - y) * w + x) * 4;
    dados[y * w + x] = DataUtils.toHalfFloat((cor[i] * 16 + cor[i + 1] / 16) / 4000);
  }
  const t = new DataTexture(dados, w, h, RedFormat, HalfFloatType);
  t.minFilter = t.magFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}

export type Folha = Mesh<PlaneGeometry, MeshLambertMaterial> & { solta: Float32Array; larga: number; alta: number };

export interface Opcoes { colunas?: number; linhas?: number; verso?: string; tinta?: string }
/** Uma peça recortada. O verso tem cor própria: aparece quando o papel vira. */
export function folha(mapa: Texture, larga: number, alta: number, { colunas = 1, linhas = 1, verso = "#cdbb8c", tinta = "#ffffff" }: Opcoes = {}): Folha {
  const material = new MeshLambertMaterial({ map: mapa, alphaTest: 0.5, alphaToCoverage: true, side: DoubleSide, color: tinta });
  const corVerso = { value: new Color(verso) };
  material.onBeforeCompile = (s) => {
    s.uniforms.verso = corVerso;
    s.fragmentShader = "uniform vec3 verso;\n" + s.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb = verso;");
  };
  const geo = new PlaneGeometry(larga, alta, colunas, linhas);
  const m = new Mesh(geo, material) as unknown as Folha;
  m.solta = Float32Array.from(geo.attributes.position.array);
  m.larga = larga;
  m.alta = alta;
  m.castShadow = m.receiveShadow = true;
  // A folha muda de forma: a caixa medida no começo esconderia a peça antes da hora.
  m.frustumCulled = false;
  return m;
}

/**
 * Aplica uma deformação a partir da folha lisa. Recebe [x, y] e devolve [x, y, z].
 * Com `chave`, a folha só é refeita quando a chave muda: papel parado não custa nada.
 */
export function deformar(f: Folha, regra: (x: number, y: number) => [number, number, number], chave?: string) {
  if (chave !== undefined && f.userData.chave === chave) return;
  f.userData.chave = chave;
  const p = f.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...regra(f.solta[i * 3], f.solta[i * 3 + 1]));
  p.needsUpdate = true;
  f.geometry.computeVertexNormals();
}

/** Curva constante a partir da borda presa: `u` é a distância até ela, `k` a curvatura. Devolve [ao longo, para fora]. */
export const arco = (u: number, k: number): [number, number] =>
  Math.abs(k) < 1e-5 ? [u, 0] : [Math.sin(k * u) / k, (1 - Math.cos(k * u)) / k];

/**
 * Camada de terra: borda rasgada em cima e embaixo, na escala certa em qualquer altura,
 * com o forro claro que aparece quando o papel rasga.
 * Só as bordas têm recorte: o miolo é liso, e o forro nem existe atrás dele, para não pintar o que ninguém vê.
 */
export function camada(mapa: Texture, larga: number, y0: number, y1: number, cor: string, forro: string, vez: number) {
  mapa.wrapS = MirroredRepeatWrapping;
  const [TL, TA, CIMA, BAIXO, BORDA] = [1700, 760, 34, 726, 90];
  const pedaco = (topo: number, base: number, desloca: number, tinta: string, comMiolo: boolean) => {
    const meio = (topo + base) / 2;
    const quanto = Math.min(TA / 2, meio - topo + CIMA);
    const pos: number[] = [];
    const uv: number[] = [];
    const indices: number[] = [];
    const quadro = (a: number, b: number, va: number, vb: number) => {
      const n = pos.length / 3;
      pos.push(-larga / 2, -a, 0, larga / 2, -a, 0, -larga / 2, -b, 0, larga / 2, -b, 0);
      uv.push(desloca, 1 - va / TA, desloca + larga / TL, 1 - va / TA, desloca, 1 - vb / TA, desloca + larga / TL, 1 - vb / TA);
      indices.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
    };
    const b = Math.min(BORDA, quanto);
    const [alto, baixo] = [topo - CIMA, base + TA - BAIXO];
    quadro(alto, alto + b, 0, b);
    quadro(baixo - b, baixo, TA - b, TA);
    if (comMiolo) {
      quadro(alto + b, meio, b, quanto);
      quadro(meio, baixo - b, TA - quanto, TA - b);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    g.addGroup(0, 12, 0);
    if (comMiolo) g.addGroup(12, 12, 1);
    const m = new Mesh(g, [new MeshLambertMaterial({ map: mapa, color: tinta, alphaTest: 0.5, alphaToCoverage: true }), new MeshLambertMaterial({ map: mapa, color: tinta })]);
    m.castShadow = m.receiveShadow = true;
    return m;
  };
  const frente = pedaco(y0, y1, vez * 0.37, cor, true);
  const claro = pedaco(y0 - 7, y1 + 9, vez * 0.37 + 0.013, forro, false);
  claro.position.z = -1.5;
  frente.add(claro);
  return frente;
}

/**
 * A raiz: uma peça só, da original até o fim. O mapa em cinza diz quando cada ponto nasce,
 * então ela cresce por todas as pontas ao mesmo tempo, e a sombra cresce junto.
 */
export function raizQueCresce(mapa: Texture, nasce: Texture, larga: number, alta: number, fundura: (y: number) => number) {
  const cresceu = { value: 0 };
  const corte = (s: { uniforms: Record<string, unknown>; fragmentShader: string }) => {
    s.uniforms.cresceu = cresceu;
    s.uniforms.nasce = { value: nasce };
    s.fragmentShader = "uniform float cresceu;\nuniform sampler2D nasce;\n" + s.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\nif (texture2D(nasce, vMapUv).r > cresceu) discard;");
  };
  const f = folha(mapa, larga, alta, { linhas: 60 });
  f.material.onBeforeCompile = corte;
  const sombra = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, map: mapa, alphaTest: 0.5, side: DoubleSide });
  sombra.onBeforeCompile = corte;
  f.customDepthMaterial = sombra;
  deformar(f, (x, y) => [x, y, fundura(alta / 2 - y)]);
  return { malha: f, cresceu };
}
