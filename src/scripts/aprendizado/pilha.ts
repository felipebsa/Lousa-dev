/**
 * A pilha de papel do painel de stacks: uma folha por camada e, em pé na dobra, as peças do caminho escolhido.
 * As poses mudam 12 vezes por segundo, como no Início. Quando tudo assenta, nada mais é desenhado.
 */
import { AmbientLight, DirectionalLight, Group, Mesh, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Raycaster, Scene, ShadowMaterial, Vector2, Vector3, WebGLRenderer } from "three";
import { parado } from "./movimento";
import { RITMO } from "./papel/ritmo";
import { criarPilha, L, P, VAO, type Camada } from "./pilha-cena";

const LONGE = 1700;
const grau = Math.PI / 180;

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

  const pilha = await criarPilha(camadas);
  const { mesa } = pilha;
  cena.add(mesa);
  const chao = new Mesh(new PlaneGeometry(1400, 1400), new ShadowMaterial({ opacity: 0.2, color: "#4a2d10" }));
  chao.rotation.x = -90 * grau;
  chao.receiveShadow = true;
  mesa.add(chao);

  const n = camadas.length;
  const { folhas, pecas } = pilha;

  let [mx, my, lx, ly] = [0, 0, 0, 0];
  let passo = -1;
  let quadro = 0;
  let visivel = true;
  let sujo = true;

  function posar(seco: boolean) {
    let mexe = pilha.posar(seco);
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
    const novo = Math.floor((agora / 1000) * RITMO.poses);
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
  const puxar = (i: number) => { pilha.puxar(i); acordar(); };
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
  return { acender: async (ids?: string[]) => { await pilha.acender(ids); acordar(); }, puxar };
}
