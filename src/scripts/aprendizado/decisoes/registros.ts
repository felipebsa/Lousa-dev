/** Tabelas ou documentos: chega um total que não é número. Um lado recusa na gravação; o outro só descobre na soma. */
import { Group } from "three";
import { cartao, chaoY, desenrolar, emPe, entre, grau, mola, noPiso, peca, por, pulso, queda, tira, vergar, type Ato } from "./apoio.ts";
import type { Folha } from "../papel/pecas.ts";

/** A borda de cima da caixa, onde ficam as tampas. */
const BOCA = -19;

export async function registros(opcao: string, lang: string): Promise<Ato> {
  const livre = opcao === "documento";
  const misto = opcao === "misto";
  const grupo = await cartao("#7a5433", "#cfae7c");
  const ruim = lang === "pt" ? "dez" : "ten";

  // Caixa: costas, os registros no meio e a frente. A frente de colunas tem uma tampa em cada vão.
  const caixas: { frente: ReturnType<typeof emPe>; costas: ReturnType<typeof emPe> }[] = [];
  const caixa = async (nome: string, larga: number, x: number, cor: string) => {
    const frente = emPe(await peca(nome, larga, 170, 0.98), 166, x, 66);
    const costas = emPe(await tira(larga * 0.98 - 14, 192, cor), 192, x, 30);
    grupo.add(costas, frente);
    caixas.push({ frente, costas });
  };
  if (misto) { await caixa("frente-2", 230, -92, "#46301d"); await caixa("envelope-p", 128, 104, "#8a6a45"); }
  else await caixa(livre ? "envelope-g" : "frente-3", 330, -34, livre ? "#8a6a45" : "#46301d");

  const vaos = misto ? [-142, -43] : [-132, -33, 66];
  const tampas = livre ? [] : await Promise.all(vaos.map(async (x) => {
    const eixo = new Group();
    const f = await tira(88, 27, "#eaa04e");
    f.rotation.x = -90 * grau;
    f.position.z = -13;
    eixo.add(f);
    por(eixo, x, BOCA, 62);
    grupo.add(eixo);
    return eixo;
  }));

  interface Voo { f: Folha; x: number; z: number; sai: number; recusa?: boolean; monte: number }
  const novo = async (nome: string, alta: number, x: number, z: number, sai: number, monte: number, recusa = false): Promise<Voo> => {
    const f = await peca(nome, nome.startsWith("etiqueta") ? 90 : 100, alta, 0.92, { linhas: 10, verso: "#e6d9b2" });
    grupo.add(f);
    return { f, x, z, sai, recusa, monte };
  };
  const voos = misto
    ? [await novo("r-120", 196, vaos[0]!, 46, 0.9, 4), await novo("etiqueta-1", 190, 92, 42, 2.3, 3), await novo("etiqueta-2", 160, 116, 52, 2.9, 2), await novo(`r-${ruim}`, 196, vaos[1]!, 46, 4.6, 1, true)]
    : [await novo("r-120", 196, vaos[0]!, 46, 0.9, 3), await novo("r-80", 196, vaos[1]!, 46, 1.4, 2), await novo(`r-${ruim}`, 196, vaos[2]!, 46, 3, 1, !livre)];

  // A soma sai em uma tira de papel, presa na parede.
  const soma = misto ? [] : await Promise.all((livre ? [`recibo-a-${ruim}`, "recibo-b"] : ["recibo"]).map((n) => peca(n, 128, 310, 0.84, { linhas: 90, verso: "#e6d9b2" })));
  const topo = 180;
  if (soma.length) {
    grupo.add(...soma);
    grupo.add(por(await tira(128, 20, "#46301d"), 234, topo - 8, 12));
  }
  const conta = 5;
  const quebra = conta + 1.1;

  return {
    grupo, marcos: [0, misto ? 2.2 : 2.9, misto ? 4.5 : conta - 0.1], fim: misto ? 6.9 : livre ? quebra + 1.3 : conta + 1.3,
    pose(t) {
      caixas.forEach(({ frente, costas }, i) => { costas.levantar(mola(t - 0.1 - i * 0.1)); frente.levantar(mola(t - 0.35 - i * 0.1)); });
      tampas.forEach((eixo, i) => {
        eixo.visible = t > 0.95;
        const v = voos.find((w) => w.x === vaos[i])!;
        eixo.rotation.x = v.recusa ? (28 - 12 * pulso(v.sai + 1, v.sai + 1.3, t)) * grau : (28 - 114 * entre(v.sai + 0.7, v.sai + 0.88, t)) * grau;
      });
      for (const { f, x, z, sai, recusa, monte } of voos) {
        const chao = noPiso(108, monte);
        const ergue = entre(sai, sai + 0.4, t);
        const passa = entre(sai + 0.32, sai + 0.8, t);
        const cai = queda(sai + 0.8, sai + 1.02, t);
        const meia = f.alta / 2;
        const fundo = recusa ? BOCA + 15 + meia : chaoY(z) + 22 + meia;
        por(f, -250 + (x + 250) * passa, chao.y + (98 - chao.y) * ergue + (fundo - 98) * cai, chao.z + (126 - chao.z) * ergue + (z - 126) * passa);
        f.rotation.set(chao.giro * (1 - ergue), 0, 0.12 * (1 - ergue) - 0.14 * pulso(sai + 0.3, sai + 0.85, t));
        let verga = 0.0008 + 0.003 * pulso(sai, sai + 0.85, t);
        if (recusa) {
          // Bate na tampa, pula para fora e cai deitado na frente da caixa.
          const pula = entre(sai + 1.05, sai + 1.4, t);
          const tomba = queda(sai + 1.35, sai + 1.85, t);
          const fim = noPiso(152);
          f.position.y += 18 * pula + (fim.y - fundo - 18) * tomba;
          f.position.z += 84 * pula + (fim.z - z - 84) * tomba;
          f.position.x += (misto ? 30 : -50) * tomba;
          f.rotation.x += fim.giro * tomba;
          f.rotation.z += 1.5 * tomba;
          verga += 0.005 * pulso(sai + 1, sai + 1.5, t);
        }
        vergar(f, verga);
      }
      soma.forEach((f, i) => {
        desenrolar(f, 30 + 232 * entre(conta, conta + 0.9, t));
        const solta = i ? entre(quebra, quebra + 0.2, t) : 0;
        const cai = i ? queda(quebra + 0.15, quebra + 0.7, t) : 0;
        const fim = noPiso(66);
        por(f, 234 + cai * 6, topo - f.alta / 2 + (fim.y + 40 - topo + f.alta / 2) * cai, 6 + solta * 74 + (fim.z + 42 - 80) * cai);
        f.rotation.set(fim.giro * cai, 0, solta * -0.12);
      });
    },
  };
}
