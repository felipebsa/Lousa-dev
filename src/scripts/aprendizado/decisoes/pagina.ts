/** Astro ou React: o que chega pronto, o que o navegador ainda precisa montar e o que muda em um clique. */
import { Group } from "three";
import { cartao, desenrolar, doisLados, emPe, entre, grau, mola, noPiso, peca, por, pulso, queda, vergar, type Ato } from "./apoio.ts";
import type { Folha } from "../papel/pecas.ts";

export async function pagina(opcao: string): Promise<Ato> {
  const react = opcao === "react";
  const ilhas = opcao === "ilhas";
  const grupo = await cartao("#77733c", "#cfae7c");
  const [E, X, Z] = [0.8, -62, 28];
  const moldura = new Group();
  const folhaPag = await peca(react ? "pag-vazia" : ilhas ? "pag-ilha" : "pag-pronta", 452, 290, 0.76, { linhas: 110, verso: "#e6d9b2" });
  moldura.add(await peca("janela", 500, 370, E), por(folhaPag, 0, -9, 5));
  const janela = emPe(moldura, 370 * E, X, Z);
  grupo.add(janela);
  const meioY = janela.position.y + 185 * E - 9;

  // O pacote de JavaScript cai ao lado, com as peças da tela escondidas atrás.
  const pacote = react || ilhas ? await peca(react ? "pacote-68" : "pacote-69", 180, 144, 0.72, { linhas: 8, verso: "#a9835a" }) : await peca("zero", 160, 106, 0.8, { linhas: 8, verso: "#e6d9b2" });
  const PX = 226;
  const PZ = 100;
  const caixa = emPe(pacote, pacote.alta, PX, PZ);
  grupo.add(caixa);

  interface Parte { g: Group; x: number; y: number; sai: number }
  const partes: Parte[] = [];
  const parte = async (nome: string, x: number, y: number, sai: number) => {
    const g = await doisLados(`w-${nome}-a`, `w-${nome}-b`, 132, 142, 0.68);
    grupo.add(g);
    partes.push({ g, x: X + x, y: meioY + y, sai });
  };
  const PACOTE = ilhas ? 2.5 : 1.9;
  if (react) for (const [i, nome] of ["total", "grafico", "lista"].entries()) await parte(nome, (i - 1) * 104, 24, PACOTE + 0.9 + i * 0.22);
  if (ilhas) await parte("total", 106, 14, PACOTE + 0.9);
  let botao: Folha | undefined;
  if (react) grupo.add((botao = await peca("botao", 170, 66, 0.74, { colunas: 8 })));
  const mao = await peca("cursor", 84, 112, 0.76);
  grupo.add(mao);
  // A ponta da seta encosta em cima do que foi clicado.
  const alvo = react ? [X + 14, meioY - 76] : ilhas ? [X + 110, meioY - 14] : [X - 92, meioY - 76];
  const clica = react ? 5 : 4.9;

  return {
    grupo, marcos: [0, PACOTE - 0.1, clica - 0.7], fim: clica + 1.5,
    pose(t) {
      janela.levantar(mola(t - 0.1));
      desenrolar(folhaPag, 20 + 205 * entre(0.75, 1.5, t), 8);

      const cai = queda(PACOTE, PACOTE + 0.45, t);
      const esvazia = entre(PACOTE + 1.75, PACOTE + 2.1, t);
      const abre = partes.length ? esvazia : 0;
      caixa.visible = cai > 0;
      caixa.levantar(1);
      caixa.position.y = janela.position.y - 43 + (1 - cai) * 380;
      caixa.rotation.set(abre * 30 * grau, 0, (1 - cai) * 0.5 + 0.05 * Math.sin((t - PACOTE) * 16) * pulso(PACOTE + 0.45, PACOTE + 0.95, t));
      vergar(pacote, 0.0008 + 0.003 * pulso(PACOTE + 0.4, PACOTE + 0.7, t));

      partes.forEach(({ g, x, y, sai }, i) => {
        const sobe = entre(sai, sai + 0.35, t);
        const vai = entre(sai + 0.25, sai + 0.75, t);
        const vira = entre(clica + 0.2 + i * 0.04, clica + 0.7 + i * 0.04, t);
        const base = caixa.position.y + pacote.alta / 2 + 9;
        g.visible = cai > 0.05;
        por(g, PX + (x - PX) * vai, (base + (y + 46 - base) * sobe) - 46 * vai, PZ - 4 - i * 4 + (Z + 14 + i - PZ + 4 + i * 4) * vai + 56 * Math.sin(vira * Math.PI));
        g.rotation.set(0, vira * Math.PI, caixa.rotation.z * (1 - sobe) - 0.22 * pulso(sai, sai + 0.75, t));
      });
      if (botao) {
        const nasce = entre(PACOTE + 1.7, PACOTE + 2, t);
        botao.visible = nasce > 0;
        por(botao, X, meioY - 76, Z + 12 + 34 * Math.sin(nasce * Math.PI) + 26 * (1 - nasce));
        botao.rotation.x = 86 * grau * (1 - nasce);
      }

      // A seta se levanta do piso, clica e se afasta para mostrar o que mudou.
      const chega = entre(clica - 0.65, clica - 0.1, t);
      const toca = pulso(clica - 0.05, clica + 0.15, t) + (partes.length ? 0 : pulso(clica + 0.45, clica + 0.65, t));
      const sai = entre(clica + 0.15, clica + 0.45, t) * (partes.length ? 1 : 0);
      const chao = noPiso(150, 5);
      mao.visible = t > clica - 0.7;
      por(mao, alvo[0]! + 24 + 40 * (1 - chega) + sai * 30, chao.y + (alvo[1]! - 32 - chao.y) * chega - sai * 40, chao.z + (Z + 44 - chao.z) * chega - toca * 18 + sai * 62);
      mao.rotation.set(chao.giro * (1 - chega), 0, toca * 0.06);
      if (botao && toca) botao.position.z -= 3 * toca;
    },
  };
}
