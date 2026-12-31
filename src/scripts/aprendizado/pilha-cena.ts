/** As folhas e as peças da pilha de stacks, sem janela nem luz: quem desenha é pilha.ts, e o teste percorre as poses. */
import { Group } from "three";
import { arco, deformar, folha, textura, type Folha } from "./papel/pecas.ts";

export const VAO = 74;
export const [L, P] = [404, 250];
/** Sem carreira escolhida, cada camada mostra as primeiras peças dela. */
const AMOSTRA = 3;
const grau = Math.PI / 180;

/** Vai até `alvo` passando um pouco do lugar, como papel grosso. Um passo por pose; pode mudar de alvo no meio. */
class Mola {
  x: number; v = 0; alvo: number; espera = 0;
  constructor(x: number) { this.x = this.alvo = x; }
  ir(alvo: number, espera = 0) { if (alvo !== this.alvo) { this.alvo = alvo; this.espera = espera; } }
  /** Devolve se ainda está se mexendo. */
  passo(seco: boolean) {
    if (seco) { this.x = this.alvo; this.v = this.espera = 0; return false; }
    if (this.espera > 0) { this.espera--; return true; }
    this.v = (this.v + (this.alvo - this.x) * 0.34) * 0.56;
    this.x += this.v;
    if (Math.abs(this.v) + Math.abs(this.alvo - this.x) > 0.004) return true;
    this.x = this.alvo; this.v = 0;
    return false;
  }
}

export interface Camada { id: string; tom: string; pecas: string[] }
interface Peca { id: string; camada: number; dobra: Group; malha: Folha; pe: Mola; lugar: Mola }

export async function criarPilha(camadas: Camada[]) {
  const mesa = new Group();
  mesa.rotation.y = -27 * grau;
  const papel = await textura("cartao");
  papel.anisotropy = 16;
  const n = camadas.length;
  const folhas = camadas.map((c, i) => {
    const grupo = new Group();
    const frente = folha(papel, L, P, { colunas: 14, linhas: 6, tinta: c.tom, verso: "#e6d9b2" });
    const forro = folha(papel, L + 8, P + 8, { colunas: 14, linhas: 6, tinta: "#fbf5e4", verso: "#e6d9b2" });
    for (const f of [forro, frente]) { f.rotation.x = -90 * grau; grupo.add(f); }
    frente.position.y = 1.6;
    // Cada folha foi largada na pilha com a mão: nenhuma cai no mesmo lugar.
    grupo.rotation.y = [0.02, -0.03, 0.035, -0.015, 0.03, -0.035, 0.015, -0.02][i % 8]!;
    mesa.add(grupo);
    // A de baixo cai primeiro.
    const cai = new Mola(1);
    cai.ir(0, (n - 1 - i) * 1.5 | 0);
    return { grupo, frente, forro, cai, puxa: new Mola(0), curva: NaN };
  });
  /** De 0, pilha fechada, a 1, aberta. */
  const vao = new Mola(0);
  vao.ir(1, n + 5);

  const pecas = new Map<string, Peca>();
  let querem = new Set<string>();
  const amostra = () => camadas.flatMap((c) => c.pecas.slice(0, AMOSTRA));

  async function acender(ids?: string[]) {
    const lista = ids ?? amostra();
    querem = new Set(lista);
    await Promise.all(lista.map(async (id) => {
      if (pecas.has(id)) return;
      const camada = camadas.findIndex((c) => c.pecas.includes(id));
      if (camada < 0) return;
      const mapa = await textura(`../../stacks/recorte/${id}`);
      if (pecas.has(id)) return;
      const malha = folha(mapa, 62, 62, { linhas: 5, verso: "#efe3bd" });
      malha.position.y = 27;
      const dobra = new Group();
      dobra.add(malha);
      folhas[camada]!.grupo.add(dobra);
      pecas.set(id, { id, camada, dobra, malha, pe: new Mola(0), lugar: new Mola(0) });
    }));
    // Outra escolha chegou enquanto as imagens vinham.
    if (querem.size !== lista.length || lista.some((id) => !querem.has(id))) return;
    // Três tempos em cada camada: deitam as que saem, andam as que ficam e só então levantam as que entram.
    const saindo = new Set([...pecas.values()].filter((p) => !querem.has(p.id) && p.pe.x > 0).map((p) => p.camada));
    camadas.forEach((c, i) => {
      // Sempre na ordem do painel: quem fica nunca precisa trocar de lado com a vizinha.
      const daqui = c.pecas.filter((id) => querem.has(id) && pecas.has(id)).map((id) => pecas.get(id)!);
      const largo = Math.min(72, (L - 56) / Math.max(1, daqui.length));
      const deita = saindo.has(i) ? 6 : 0;
      let anda = 0;
      daqui.forEach((p, k) => {
        const x = (k - (daqui.length - 1) / 2) * largo;
        // Cada peça corre no seu trilho, uma atrás da outra.
        p.dobra.position.z = P / 2 - 14 - k * 2.5;
        p.dobra.scale.setScalar(Math.min(1, largo / 60));
        // Quem estava deitada já aparece no lugar novo; quem está em pé anda até ele.
        if (p.pe.x < 0.05) p.lugar.x = x;
        else if (Math.abs(p.lugar.x - x) > 1) anda = 6;
        p.lugar.ir(x, deita);
      });
      daqui.forEach((p, k) => p.pe.ir(1, 1 + i + k + deita + anda));
    });
    for (const p of pecas.values()) if (!querem.has(p.id)) p.pe.ir(0);
  }

  function posar(seco: boolean) {
    let mexe = vao.passo(seco);
    folhas.forEach((f, i) => {
      mexe = f.cai.passo(seco) || mexe;
      mexe = f.puxa.passo(seco) || mexe;
      const altura = (n - 1 - i) * (7 + (VAO - 7) * vao.x);
      // Encostou, parou: uma folha não entra na de baixo.
      const cai = Math.max(0, f.cai.x);
      f.grupo.position.set(cai * 60, altura + cai * 420 + 4, f.puxa.x * 46);
      f.grupo.rotation.z = cai * 0.5;
      f.grupo.visible = cai < 0.98;
      // Papel solto verga nas pontas: mais enquanto cai, quase nada em repouso.
      const curva = 0.00045 + 0.00035 * vao.x + Math.min(Math.abs(f.cai.v) * 0.008, cai * 0.012) + Math.abs(f.puxa.v) * 0.004;
      if (curva !== f.curva) {
        f.curva = curva;
        const regra = (x: number, y: number): [number, number, number] => { const [r, z] = arco(Math.abs(x), curva); return [Math.sign(x) * r, y, -z]; };
        deformar(f.frente, regra);
        deformar(f.forro, regra);
      }
    });
    for (const p of pecas.values()) {
      const antes = p.pe.x;
      // Com a pilha fechada não há altura para ficar de pé.
      if (seco || vao.x > 0.86) mexe = p.pe.passo(seco) || mexe;
      else mexe = true;
      mexe = p.lugar.passo(seco) || mexe;
      // Deitou, ficou: sem isto o balanço da mola faria a peça piscar no papel.
      if (p.pe.alvo === 0 && p.pe.x < 0.05) p.pe.x = p.pe.v = 0;
      p.dobra.visible = p.pe.x > 0.01;
      p.dobra.position.x = p.lugar.x;
      // Assenta na curva da folha; longe do meio a folha é inclinada, e o canto da peça pede um pouco mais de altura.
      const curva = folhas[p.camada]!.curva;
      p.dobra.position.y = 4 - (curva * p.lugar.x ** 2) / 2 + curva * Math.abs(p.lugar.x) * 31;
      // Fica de pé na dobra, um pouco para trás, no ângulo de quem olha.
      p.dobra.rotation.x = -(88 - 82 * p.pe.x) * grau;
      const k = seco ? 0 : (p.pe.x - antes) * 0.03;
      deformar(p.malha, (x, y) => { const [r, z] = arco(y + 31, k + 0.0012); return [x, r - 31, -z]; });
    }
    return mexe;
  }

  const puxar = (i: number) => folhas.forEach((f, k) => f.puxa.ir(k === i ? 1 : 0));
  return { mesa, folhas, pecas, acender, posar, puxar };
}
