/**
 * A pilha de papel do painel de stacks: uma folha por camada e, em pé na dobra, as peças do caminho escolhido.
 * As poses mudam 12 vezes por segundo, como no Início. Quando tudo assenta, nada mais é desenhado.
 */
import { AmbientLight, DirectionalLight, Group, Mesh, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Raycaster, Scene, ShadowMaterial, Vector2, Vector3, WebGLRenderer } from "three";
import { parado } from "./movimento";
import { arco, deformar, folha, textura, type Folha } from "./papel/pecas";

const POSES = 12;
const VAO = 74;
const [L, P] = [404, 250];
const LONGE = 1700;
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

interface Camada { id: string; tom: string; pecas: string[] }
interface Peca { id: string; camada: number; dobra: Group; malha: Folha; pe: Mola; lugar: Mola; ordem: number }

export async function montarPilha(caixa: HTMLElement, camadas: Camada[], abrir: (id: string) => void) {
  const janela = caixa.querySelector("canvas")!;
  const leve = matchMedia("(pointer: coarse)").matches;
  const renderer = new WebGLRenderer({ canvas: janela, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const cena = new Scene();
  const camera = new PerspectiveCamera(20, 1, 400, 3200);
  const luz = new DirectionalLight("#fff6e6", 2.5);
  luz.castShadow = true;
  luz.shadow.mapSize.setScalar(leve ? 1024 : 2048);
  luz.shadow.radius = 5;
  luz.shadow.bias = -0.0012;
  luz.shadow.normalBias = 1.2;
  Object.assign(luz.shadow.camera, { left: -420, right: 420, top: 420, bottom: -420, near: 50, far: 2200 });
  cena.add(new AmbientLight("#fff1dc", 1.45), luz);

  const mesa = new Group();
  mesa.rotation.y = -27 * grau;
  cena.add(mesa);
  const chao = new Mesh(new PlaneGeometry(1400, 1400), new ShadowMaterial({ opacity: 0.2, color: "#4a2d10" }));
  chao.rotation.x = -90 * grau;
  chao.receiveShadow = true;
  mesa.add(chao);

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
      pecas.set(id, { id, camada, dobra, malha, pe: new Mola(0), lugar: new Mola(0), ordem: 0 });
    }));
    // Outra escolha chegou enquanto as imagens vinham.
    if (querem.size !== lista.length || lista.some((id) => !querem.has(id))) return;
    camadas.forEach((c, i) => {
      const daqui = lista.filter((id) => c.pecas.includes(id) && pecas.has(id));
      const largo = Math.min(72, (L - 56) / Math.max(1, daqui.length));
      daqui.forEach((id, k) => {
        const p = pecas.get(id)!;
        const x = (k - (daqui.length - 1) / 2) * largo;
        // Cada peça corre no seu trilho, uma atrás da outra: ao trocar de lugar, nenhuma atravessa a vizinha.
        p.dobra.position.z = P / 2 - 14 - k * 2.5;
        p.dobra.scale.setScalar(Math.min(1, largo / 60));
        // Quem estava deitada já aparece no lugar novo; quem está em pé anda até ele.
        if (p.pe.x < 0.05) p.lugar.x = x;
        p.lugar.ir(x);
        p.ordem = i + k;
      });
    });
    // Primeiro deitam as que saem; só depois levantam as que entram na mesma camada.
    const saindo = new Set([...pecas.values()].filter((p) => !querem.has(p.id) && p.pe.x > 0).map((p) => p.camada));
    for (const p of pecas.values()) p.pe.ir(querem.has(p.id) ? 1 : 0, querem.has(p.id) ? 1 + p.ordem + (saindo.has(p.camada) ? 5 : 0) : 0);
    acordar();
  }

  let [mx, my, lx, ly] = [0, 0, 0, 0];
  let passo = -1;
  let quadro = 0;
  let visivel = true;
  let sujo = true;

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
      p.dobra.position.y = 3 - (folhas[p.camada]!.curva * p.lugar.x ** 2) / 2;
      // Fica de pé na dobra, um pouco para trás, no ângulo de quem olha.
      p.dobra.rotation.x = -(88 - 82 * p.pe.x) * grau;
      const k = seco ? 0 : (p.pe.x - antes) * 0.03;
      deformar(p.malha, (x, y) => { const [r, z] = arco(y + 31, k + 0.0012); return [x, r - 31, -z]; });
    }
    if (!seco) {
      lx += (mx - lx) * 0.22; ly += (my - ly) * 0.22;
      mexe = Math.abs(mx - lx) + Math.abs(my - ly) > 0.01 || mexe;
    }
    luz.position.set(-300 - lx * 560, 1000 - ly * 300, 900);
    return mexe;
  }

  let medida = "";
  function medir() {
    const [w, h] = [janela.clientWidth, janela.clientHeight];
    if (!w || !h || medida === `${w} ${h}`) return;
    medida = `${w} ${h}`;
    renderer.setSize(w, h, false);
    const estreita = w < 620;
    // A pilha inteira cabe na altura; os nomes ficam à direita.
    const alta = (n - 1) * VAO + 176;
    const nomes = estreita ? 128 : 168;
    const escala = Math.min(h / alta, (w - nomes) / (L + 92));
    camera.aspect = w / h;
    camera.fov = (Math.atan(h / escala / 2 / LONGE) * 360) / Math.PI;
    const meio = ((n - 1) * VAO) / 2 + 12;
    const inclina = 19 * grau;
    camera.position.set(0, meio + Math.sin(inclina) * LONGE, Math.cos(inclina) * LONGE);
    camera.lookAt(0, meio, 0);
    camera.setViewOffset(w, h, nomes / 2 - (estreita ? 4 : 0), 0, w, h);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    luz.target.position.set(0, meio, 0);
    cena.add(luz.target);
    mesa.updateMatrixWorld();
    // Cada nome fica na altura do canto direito da folha dele, com a pilha já aberta.
    caixa.querySelectorAll<HTMLElement>("li").forEach((li, i) => {
      const ponta = mesa.localToWorld(new Vector3(L / 2, (n - 1 - i) * VAO - 8, 24 - P / 2)).project(camera);
      li.style.setProperty("--y", `${((1 - ponta.y) / 2) * h}px`);
    });
    sujo = true;
  }

  function andar(agora: number) {
    quadro = 0;
    if (!visivel || document.hidden) return;
    medir();
    const novo = Math.floor((agora / 1000) * POSES);
    let mexe = true;
    if (novo !== passo || parado.matches) {
      passo = novo;
      mexe = posar(parado.matches);
      renderer.render(cena, camera);
      sujo = false;
    }
    if (mexe || sujo) acordar();
  }
  function acordar() { if (!quadro) quadro = requestAnimationFrame(andar); }

  // Passar por um nome ou pela folha puxa a folha para fora; tocar numa peça abre a ficha dela.
  const puxar = (i: number) => { folhas.forEach((f, k) => f.puxa.ir(k === i ? 1 : 0)); acordar(); };
  caixa.querySelectorAll<HTMLElement>("[data-folha]").forEach((a, i) => {
    a.addEventListener("pointerenter", () => puxar(i));
    a.addEventListener("pointerleave", () => puxar(-1));
    a.addEventListener("focus", () => puxar(i));
    a.addEventListener("blur", () => puxar(-1));
  });
  const raio = new Raycaster();
  const naPeca = (e: PointerEvent | MouseEvent) => {
    const r = janela.getBoundingClientRect();
    raio.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
    const alvos = [...[...pecas.values()].filter((p) => p.pe.x > 0.5).map((p) => p.malha), ...folhas.map((f) => f.frente)];
    const toque = raio.intersectObjects(alvos, false)[0]?.object;
    const peca = [...pecas.values()].find((p) => p.malha === toque);
    return { peca, folha: peca ? peca.camada : folhas.findIndex((f) => f.frente === toque) };
  };
  if (!leve) {
    janela.addEventListener("pointermove", (e) => {
      const r = janela.getBoundingClientRect();
      mx = (e.clientX - r.left) / r.width - 0.5;
      my = (e.clientY - r.top) / r.height - 0.5;
      const { peca, folha: i } = naPeca(e);
      janela.style.cursor = peca ? "pointer" : "";
      janela.title = peca ? (document.querySelector(`[data-peca="${peca.id}"] strong`)?.textContent ?? "") : "";
      puxar(i);
    }, { passive: true });
    janela.addEventListener("pointerleave", () => { mx = my = 0; puxar(-1); });
  }
  janela.addEventListener("click", (e) => { const { peca } = naPeca(e); if (peca) abrir(peca.id); });

  new IntersectionObserver(([e]) => { visivel = e!.isIntersecting; if (visivel) { sujo = true; acordar(); } }).observe(janela);
  new ResizeObserver(() => { sujo = true; acordar(); }).observe(janela);
  document.addEventListener("visibilitychange", () => { sujo = true; acordar(); });
  document.addEventListener("movimento", () => { sujo = true; acordar(); });

  medir();
  await renderer.compileAsync(cena, camera);
  caixa.setAttribute("data-viva", "");
  acordar();
  return { acender };
}
