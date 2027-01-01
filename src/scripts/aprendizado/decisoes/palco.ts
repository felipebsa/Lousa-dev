/**
 * O palco das decisões: um cartão de papel que conta uma história curta e para.
 * As poses mudam 12 vezes por segundo, como no Início. Trocar de opção vira o cartão, e a outra história está no verso.
 */
import { AmbientLight, DirectionalLight, Group, Mesh, type MeshLambertMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Scene, ShadowMaterial, WebGLRenderer } from "three";
import { parado } from "../movimento";
import { RITMO } from "../papel/ritmo";
import type { Ato } from "./apoio";
import { CENAS } from "./cenas";

const LONGE = 1500;
/** O pedaço do cartão que precisa caber na janela, em unidades da cena. */
const [LARGO, ALTO, MEIO] = [664, 516, -45];
/** Quanto dura cada metade da virada, em segundos. */
const VIRA = 0.34;

export async function montarAto(secao: HTMLElement, escolhida: () => string, marcar: (passo: number) => void) {
  const janela = secao.querySelector("canvas")!;
  const leve = matchMedia("(pointer: coarse)").matches;
  const renderer = new WebGLRenderer({ canvas: janela, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const cena = new Scene();
  const camera = new PerspectiveCamera(20, LARGO / ALTO, 300, 2600);
  camera.position.set(0, MEIO + 90, LONGE);
  camera.lookAt(0, MEIO, 0);
  const luz = new DirectionalLight("#fff6e6", 2.45);
  luz.castShadow = true;
  luz.shadow.mapSize.setScalar(leve ? 1024 : 2048);
  luz.shadow.radius = 6;
  luz.shadow.bias = -0.0012;
  luz.shadow.normalBias = 1.2;
  Object.assign(luz.shadow.camera, { left: -430, right: 430, top: 400, bottom: -400, near: 50, far: 2200 });
  luz.position.set(-330, 560, 900);
  const mesa = new Mesh(new PlaneGeometry(1200, 1000), new ShadowMaterial({ opacity: 0.24, color: "#4a2d10" }));
  mesa.receiveShadow = true;
  // Para na altura do piso: abaixo dele apareceria a sombra de quem está em cima.
  mesa.position.set(0, 260, -14);
  const eixo = new Group();
  cena.add(new AmbientLight("#fff1dc", 1.34), luz, mesa, eixo);

  const prontos = new Map<string, Promise<Ato>>();
  const criar = (opcao: string) => {
    if (!prontos.has(opcao)) prontos.set(opcao, CENAS[secao.dataset.ato!]!(opcao, secao.dataset.lang!).then(async (ato) => {
      ato.grupo.traverse((o) => { if (o instanceof Mesh) { const { map } = o.material as MeshLambertMaterial; if (map) renderer.initTexture(map); } });
      ato.pose(0);
      await renderer.compileAsync(ato.grupo, camera, cena);
      return ato;
    }));
    return prontos.get(opcao)!;
  };

  let ato: Ato | undefined;
  /** O segundo da história, e a que instante do relógio ele corresponde. */
  let t = 0;
  let zero = NaN;
  let chega = NaN;
  let sai: { ato: Ato; desde: number; sentido: number } | undefined;
  let lado = 1;
  let passo = -1;
  let marcado = -1;
  let quadro = 0;
  let visivel = false;
  let sujo = true;
  const agoraEm = () => performance.now() / 1000;

  function avisar() {
    const i = t >= ato!.marcos[2] ? 2 : t >= ato!.marcos[1] ? 1 : 0;
    if (i !== marcado) marcar((marcado = i));
  }

  /** Faz a pose e diz se ainda há o que mexer. */
  function posar(agora: number) {
    if (sai) {
      const p = (agora - sai.desde) / VIRA;
      if (p < 1) { eixo.rotation.y = lado * -90 * p * p * (Math.PI / 180); return true; }
      sai = undefined;
      eixo.clear();
      eixo.add(ato!.grupo);
      chega = agora;
      zero = agora + VIRA * 0.5;
    }
    const q = Math.min(1, (agora - chega) / VIRA);
    const virando = !parado.matches && q < 1;
    eixo.rotation.y = virando ? lado * 90 * (1 - q) ** 2 * (Math.PI / 180) : 0;
    if (!parado.matches) t = Math.min(ato!.fim, Math.max(0, agora - zero));
    ato!.pose(t);
    avisar();
    return virando || (!parado.matches && t < ato!.fim);
  }

  let medida = "";
  function medir() {
    const [w, h] = [janela.clientWidth, janela.clientHeight];
    if (!w || !h || medida === `${w} ${h}`) return;
    medida = `${w} ${h}`;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = (Math.atan(Math.max(ALTO, LARGO / camera.aspect) / 2 / LONGE) * 360) / Math.PI;
    camera.updateProjectionMatrix();
    sujo = true;
  }

  function andar() {
    quadro = 0;
    if (!visivel || document.hidden || !ato) return;
    medir();
    const agora = agoraEm();
    // A cena só começa quando a pessoa chega nela.
    if (Number.isNaN(zero)) zero = agora;
    const novo = Math.floor(agora * RITMO.poses);
    let mexe = true;
    if (novo !== passo || sujo) {
      passo = novo;
      sujo = false;
      mexe = posar(agora);
      renderer.render(cena, camera);
    }
    if (mexe || sujo) acordar();
  }
  function acordar() { if (!quadro) quadro = requestAnimationFrame(andar); }
  const refazer = () => { sujo = true; acordar(); };

  /** Com os desenhos parados, cada passo mostra como ele termina. */
  const final = (i: number) => ato!.retratos?.[i] ?? (i < 2 ? ato!.marcos[i + 1]! - 0.1 : ato!.fim);
  function ir(i: number) {
    if (!ato || sai) return;
    if (parado.matches) t = final(i);
    else zero = agoraEm() - ato.marcos[i]!;
    marcado = i;
    refazer();
  }
  async function trocar(opcao: string, sentido: number) {
    const nova = await criar(opcao);
    // Outra escolha chegou enquanto as peças vinham.
    if (opcao !== escolhida() || nova === ato) return;
    const antes = ato;
    ato = nova;
    marcado = -1;
    if (parado.matches || !antes) {
      eixo.clear();
      eixo.add(ato.grupo);
      sai = undefined;
      t = final(2);
    } else {
      // No meio de uma virada, o cartão que está saindo continua o caminho dele.
      sai ??= { ato: antes, desde: agoraEm(), sentido };
      lado = sentido;
    }
    refazer();
  }

  new IntersectionObserver(([e]) => { visivel = e!.isIntersecting; if (visivel) refazer(); }, { threshold: 0.35 }).observe(janela);
  new ResizeObserver(refazer).observe(janela);
  document.addEventListener("visibilitychange", refazer);
  document.addEventListener("movimento", () => { if (ato) { t = final(2); zero = agoraEm() - t; } refazer(); });
  janela.addEventListener("webglcontextrestored", refazer);

  await trocar(escolhida(), 1);
  if (!parado.matches) t = 0;
  secao.setAttribute("data-viva", "");
  acordar();
  return { ir, trocar };
}
