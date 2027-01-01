/**
 * O palco de papel do Início: uma cena 3D do tamanho da página, vista por uma janela que acompanha a rolagem.
 * As poses mudam 12 vezes por segundo, como em stop-motion; a rolagem é sempre lisa.
 * Só desenha quando algo mudou, e só refaz a sombra quando o papel ou a luz mudaram.
 */
import { AmbientLight, Object3D, DirectionalLight, Group, InstancedMesh, Mesh, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Scene, ShadowMaterial, WebGLRenderer, type Texture } from "three";
import { parado } from "../movimento";
import * as cenas from "./cenas";
import { camada, nascimento, raizQueCresce, textura } from "./pecas";
import { RITMO } from "./ritmo.ts";

const LONGE = 1500;
const POSES = RITMO.poses;
/** De quanto em quanto a sombra é refeita na rolagem, em pixels. No meio do caminho ela é reaproveitada. */
const TRECHO = 200;
const CORES = [["#625d33", "#fbf5e4"], ["#474525", "#cfa066"], ["#5a3c24", "#efe3bd"], ["#3c3a1e", "#cfa066"], ["#4a4927", "#efe3bd"], ["#4a321f", "#cfa066"], ["#252414", "#efe3bd"]];

/** Um resumo de tudo que pode ter mudado numa cena desde a última pose. */
function retrato(grupo: Group) {
  const partes: (number | boolean)[] = [];
  const ver = (o: Object3D) => {
    partes.push(o.visible);
    if (!o.visible) return;
    partes.push(o.position.x, o.position.y, o.position.z, o.rotation.x, o.rotation.y, o.rotation.z);
    if (o instanceof InstancedMesh) partes.push(o.instanceMatrix.version);
    else if (o instanceof Mesh) partes.push((o.geometry.attributes.position as unknown as { version: number }).version);
    o.children.forEach(ver);
  };
  ver(grupo);
  return partes.join();
}

export async function montarPalco(entrada: HTMLElement, janela: HTMLCanvasElement) {
  const leve = matchMedia("(pointer: coarse)").matches;
  const renderer = new WebGLRenderer({ canvas: janela, antialias: true, alpha: true, powerPreference: "low-power" });
  // Se a máquina não acompanha a rolagem, a cena perde nitidez antes de perder fluidez.
  const FOLGAS = [1, 0.8, 0.64];
  let folga = 0;
  // Nem tela enorme pede mais de quatro milhões de pontos: a textura do papel não tem mais detalhe que isso.
  const nitidez = () => Math.max(0.7, Math.min(devicePixelRatio, leve ? 1.75 : 2, Math.sqrt(4e6 / Math.max(1, janela.clientWidth * janela.clientHeight))) * FOLGAS[folga]);
  renderer.setPixelRatio(nitidez());
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const cena = new Scene();
  const camera = new PerspectiveCamera(30, 1, 200, 2600);
  const luz = new DirectionalLight("#fff6e6", 2.45);
  luz.castShadow = true;
  luz.shadow.mapSize.setScalar(leve ? 1024 : 2048);
  luz.shadow.radius = 8;
  luz.shadow.bias = -0.0012;
  luz.shadow.normalBias = 1.2;
  cena.add(new AmbientLight("#fff1dc", 1.32), luz, luz.target);
  const parede = new Mesh(new PlaneGeometry(1, 1), new ShadowMaterial({ opacity: 0.32, color: "#4a2d10" }));
  parede.receiveShadow = true;
  parede.position.z = -10;
  cena.add(parede);

  const alvos = [...entrada.querySelectorAll<HTMLElement>("[data-cena]")];
  const batidas = [...entrada.querySelectorAll<HTMLElement>("[data-camada]")];
  // Duas raízes desenhadas: a do computador passa pelo meio da página e a do celular corre pela esquerda.
  const pares = new Map<string, Promise<[Texture, Texture]>>();
  const parDaRaiz = (nome: string) => {
    if (!pares.has(nome)) pares.set(nome, Promise.all([textura(nome), nascimento(`${nome}-mapa`)]));
    return pares.get(nome)!;
  };
  const nomeDaRaiz = () => (innerWidth > 760 ? "raiz-longa" : "raiz-longa-cel");
  const [tCamada, heroi, primeiroPar] = await Promise.all([textura("camada"), cenas.livro(), parDaRaiz(nomeDaRaiz())]);
  let par = { nome: nomeDaRaiz(), mapas: primeiroPar };
  const lista: { alvo: HTMLElement; cena: cenas.Cena; desde: number; y: number; antes: string }[] = [];
  cena.add(heroi.grupo);
  let terra = new Group();
  let raiz: ReturnType<typeof raizQueCresce> | undefined;
  let raizY = 0;
  let raizAlta = 1;
  let [W, H, medida] = [0, 0, ""];
  let ondeFica: (b: (typeof lista)[number]) => void = () => {};

  const caixa = (el: Element) => {
    const [r, e] = [el.getBoundingClientRect(), entrada.getBoundingClientRect()];
    return { x: r.left - e.left + r.width / 2 - e.width / 2, y: r.top - e.top + r.height / 2, topo: r.top - e.top, w: r.width, h: r.height };
  };

  function medir() {
    const e = entrada.getBoundingClientRect();
    const nova = [e.width, e.height, janela.clientHeight].join();
    if (nova === medida) return;
    medida = nova;
    [W, H] = [janela.clientWidth, janela.clientHeight];
    renderer.setPixelRatio(nitidez());
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.fov = (Math.atan(H / 2 / LONGE) * 360) / Math.PI;
    camera.updateProjectionMatrix();
    const s = luz.shadow.camera;
    [s.left, s.right, s.top, s.bottom, s.near, s.far] = [-W / 2 - 60, W / 2 + 60, H / 2 + 160 + TRECHO / 2, -H / 2 - 60 - TRECHO / 2, 50, 1800];
    s.updateProjectionMatrix();
    parede.scale.set(W * 1.4, 1400, 1);
    parede.position.y = -300;

    // Terra: cada camada fica um pouco mais ao fundo, e a de cima faz sombra na de baixo.
    terra.traverse((o) => { if (o instanceof Mesh) { o.geometry.dispose(); [o.material].flat().forEach((m) => (m as { dispose(): void }).dispose()); } });
    cena.remove(terra);
    terra = new Group();
    const chao = parseFloat(getComputedStyle(entrada).getPropertyValue("--chao")) + 22;
    const topos = [chao, chao + 122, ...batidas.map((b) => caixa(b).topo), e.height + 90];
    const larga = Math.max(W * 1.25, 1700);
    for (let i = 0; i < topos.length - 1; i++) {
      const [cor, forro] = CORES[i % CORES.length];
      const c = camada(tCamada, larga, topos[i] - (i ? 70 : 0), topos[i + 1], cor, forro, i);
      c.position.z = 40 - i * 13;
      terra.add(c);
    }
    cena.add(terra);
    const fundura = (y: number) => {
      let i = topos.findIndex((t) => t > y);
      i = i < 0 ? topos.length - 1 : i;
      return 40 - Math.max(0, i - 1) * 13 + 11;
    };

    const r = caixa(entrada.querySelector(".i-raiz")!);
    if (par.nome !== nomeDaRaiz()) {
      const nome = nomeDaRaiz();
      void parDaRaiz(nome).then((mapas) => { par = { nome, mapas }; medida = ""; passo = -1; acordar(); });
    }
    if (raiz) { cena.remove(raiz.malha); raiz.malha.geometry.dispose(); }
    const daqui = par.nome === "raiz-longa-cel";
    const esc = r.w / (daqui ? 288 : 470);
    const [lw, lh] = daqui ? [390 * esc, 3580 * esc] : [1000 * esc, 3520 * esc];
    raizY = r.topo;
    raizAlta = lh;
    raiz = raizQueCresce(...par.mapas, lw, lh, (y) => (fundura(raizY + y - 30) + fundura(raizY + y + 30)) / 2);
    raiz.malha.position.set(r.x - r.w / 2 - (daqui ? 51 : 564) * esc + lw / 2, -raizY - lh / 2, 0);
    cena.add(raiz.malha);
    const l = caixa(entrada.querySelector(".i-livro")!);
    const larguraLivro = entrada.querySelector<HTMLElement>(".i-livro")!.offsetWidth * escalaDe(".ini-palco");
    // Encolhe pela base: a capa aberta cabe abaixo do menu e, no celular, não encosta no botão.
    const cabe = innerWidth > 760 ? 0.93 : 0.9;
    const escLivro = larguraLivro / 286;
    // A capa fica uns 100 à frente da página: desconta a perspectiva para a árvore cair em cima da raiz.
    heroi.grupo.position.set(l.x * (1 - 100 / LONGE) - 36 * escLivro, -l.y - 184 * escLivro * (1 - cabe), 58);
    heroi.grupo.scale.setScalar(escLivro * cabe);
    ondeFica = (b) => {
      const c = caixa(b.alvo);
      b.y = c.y;
      b.cena.grupo.position.set(c.x, -c.y, fundura(c.y) + 6);
      b.cena.grupo.scale.setScalar(c.w / 440);
    };
    lista.forEach(ondeFica);
  }
  const escalaDe = (seletor: string) => parseFloat(getComputedStyle(entrada.querySelector(seletor)!).scale) || 1;

  // A luz é uma lâmpada: segue o ponteiro devagar e as sombras vão junto.
  let [mx, my, lx, ly] = [0, 0, 0, 0];
  if (!leve) addEventListener("pointermove", (ev) => { mx = ev.clientX / innerWidth - 0.5; my = ev.clientY / innerHeight - 0.5; acordar(); }, { passive: true });
  const capa = entrada.querySelector<HTMLElement>(".i-livro")!;
  capa.addEventListener("pointerenter", () => heroi.abrir(true));
  capa.addEventListener("pointerleave", () => heroi.abrir(false));

  let comeco = NaN;
  let passo = -1;
  let cresceu = 0;
  let ultimoTopo = NaN;
  let visivel = true;
  let quadro = 0;

  let antesHeroi = "";
  /** Faz a pose e diz se alguma coisa saiu do lugar. */
  function posar(agora: number, topo: number) {
    let mudou = false;
    const parada = parado.matches;
    if (Number.isNaN(comeco)) comeco = agora;
    const t = parada ? 30 : (passo - Math.ceil((comeco / 1000) * POSES)) / POSES;
    const p = parada ? 0 : passo;
    heroi.grupo.visible = topo < H + 200;
    if (heroi.grupo.visible) heroi.pose(t, p);
    const novo = retrato(heroi.grupo);
    if (novo !== antesHeroi) [antesHeroi, mudou] = [novo, true];
    for (const b of lista) {
      const perto = b.y > topo - 500 && b.y < topo + H + 500;
      if (Number.isNaN(b.desde) && b.y < topo + H * 0.78) b.desde = passo;
      b.cena.grupo.visible = perto && (parada || !Number.isNaN(b.desde));
      if (b.cena.grupo.visible) b.cena.pose(parada ? 30 : (passo - b.desde) / POSES, p);
      const agoraEsta = retrato(b.cena.grupo);
      if (agoraEsta !== b.antes) [b.antes, mudou] = [agoraEsta, true];
    }
    if (raiz) {
      // Ao entrar, cresce sozinha até encher a primeira tela; depois, desce com a rolagem.
      const total = document.documentElement.scrollHeight - innerHeight;
      const olho = 0.74 + 0.26 * Math.min(1, scrollY / Math.max(1, total)) ** 6;
      const quer = Math.min(topo + H * olho - raizY, 330 + 2600 * Math.max(0, t - 0.9)) * (t > 0.9 ? 1 : 0);
      const meta = parada ? 1 : Math.max(Math.min(1, t * 0.5) * 0.09, quer / raizAlta);
      const falta = meta - cresceu;
      cresceu = parada || Math.abs(falta) < 0.0002 ? meta : cresceu + falta * 0.24;
      if (raiz.cresceu.value !== cresceu) [raiz.cresceu.value, mudou] = [cresceu, true];
    }
    if (!parada && Math.abs(mx - lx) + Math.abs(my - ly) > 0.004) { lx += (mx - lx) * 0.18; ly += (my - ly) * 0.18; mudou = true; }
    return mudou;
  }

  /** Mede a rolagem de verdade: a mediana de 24 quadros seguidos decide se a nitidez cai um degrau. */
  let folego: number[] = [];
  let ultimoQuadro = 0;
  function respirar(agora: number, rolando: boolean) {
    const passou = agora - ultimoQuadro;
    ultimoQuadro = agora;
    if (!rolando || passou > 400) { folego = []; return; }
    folego.push(passou);
    if (folego.length < 24) return;
    const meio = folego.sort((a, b) => a - b)[12];
    folego = [];
    if (meio > 24 && folga < FOLGAS.length - 1) { folga++; renderer.setPixelRatio(nitidez()); }
  }

  let ancora = NaN;
  let rolava = false;
  function andar(agora: number) {
    quadro = 0;
    if (!visivel || document.hidden) return;
    const antes = medida;
    medir();
    const topo = janela.getBoundingClientRect().top - entrada.getBoundingClientRect().top;
    const novo = Math.floor((agora / 1000) * POSES);
    let mudou = medida !== antes || Number.isNaN(ultimoTopo);
    if (novo !== passo) { passo = novo; mudou = posar(agora, topo) || mudou; }
    const rolou = topo !== ultimoTopo;
    respirar(agora, rolou && rolava);
    rolava = rolou;
    if (mudou || rolou) {
      ultimoTopo = topo;
      const y = -(topo + H / 2);
      camera.position.set(0, y, LONGE);
      // A luz anda em trechos. Como os raios são paralelos, a sombra não muda de lugar no papel.
      const base = Math.round(y / TRECHO) * TRECHO;
      if (mudou || base !== ancora) {
        ancora = base;
        luz.position.set(-330 - lx * 620, base + 520 - ly * 420, 900);
        luz.target.position.set(0, base, 0);
        renderer.shadowMap.needsUpdate = true;
      }
      renderer.render(cena, camera);
    }
    if (!parado.matches) acordar();
  }
  function acordar() { if (!quadro) quadro = requestAnimationFrame(andar); }

  medir();
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel) acordar(); }).observe(entrada);
  new ResizeObserver(() => { passo = -1; acordar(); }).observe(entrada);
  addEventListener("scroll", () => { if (parado.matches) passo = -1; acordar(); }, { passive: true });
  document.addEventListener("visibilitychange", acordar);
  janela.addEventListener("webglcontextrestored", () => { ultimoTopo = NaN; acordar(); });
  document.addEventListener("movimento", () => { passo = -1; comeco = NaN; acordar(); });
  await renderer.compileAsync(cena, camera);

  /** As cenas de baixo chegam depois, uma por vez, já prontas para a placa de vídeo. */
  async function trazer() {
    for (const alvo of alvos) {
      const nova = await cenas[alvo.dataset.cena as "calendario" | "codigo" | "abas" | "casa"]();
      nova.grupo.traverse((o) => { if (o instanceof Mesh) renderer.initTexture((o.material as { map: Texture }).map); });
      await renderer.compileAsync(nova.grupo, camera, cena);
      nova.grupo.visible = false;
      const b = { alvo, cena: nova, desde: NaN, y: 0, antes: "" };
      lista.push(b);
      ondeFica(b);
      cena.add(nova.grupo);
      passo = -1;
      acordar();
    }
  }
  trazer().catch((e) => console.warn("Uma cena de papel não abriu:", e));
  return { comecar() { medida = ""; comeco = NaN; passo = -1; ultimoTopo = NaN; acordar(); } };
}
