/** Um programa ou vários: a venda baixa o estoque, o pedido falha, e a pergunta é quem devolve o item. */
import { Group } from "three";
import { arco, deformar } from "../papel/pecas.ts";
import { cartao, chaoY, emPe, entre, grau, mola, noPiso, peca, por, pulso, queda, tira, vergar, type Ato } from "./apoio.ts";

export async function venda(opcao: string): Promise<Ato> {
  const separados = opcao === "servicos";
  const modular = opcao === "modular";
  const grupo = await cartao(separados ? "#6d4a2d" : "#77733c", "#cfae7c");

  // Uma pasta é um programa. No modular ela é uma só, com um lado para cada assunto.
  const Z = 38;
  const E = separados ? 0.8 : 0.88;
  const X = separados ? 176 : 119;
    const pastas: ReturnType<typeof emPe>[] = [];
  const lados = [new Group(), new Group()];
  const alta = 300 * E;
  const cores = separados ? ["#cfae7c", "#aea878"] : ["#e2c48f"];
  if (cores.length === 1) {
    const g = new Group();
    g.add(await peca("pasta-g", 540, 300, E, { tinta: cores[0] }), ...lados);
    if (modular) for (const [i, cor] of ["#b9783f", "#8d8a50"].entries()) lados[i]!.add(por(await tira(206, 196, cor), 0, -16, 2.5));
    lados[0]!.position.x = -X;
    lados[1]!.position.x = X;
    pastas.push(emPe(g, alta, 0, Z));
  } else for (const [i, cor] of cores.entries()) {
    lados[i]!.add(await peca("pasta-p", 270, 300, E, { tinta: cor }));
    pastas.push(emPe(lados[i]!, alta, i ? X : -X, Z));
  }
  grupo.add(...pastas);

  // O estoque é um bloco de folhas: virar a folha de cima é tirar um item.
  const nove = await peca("n-9", 140, 150, 0.84);
  por(nove, 0, -22, 5);
  const dez = await peca("n-10", 140, 150, 0.84, { linhas: 14, verso: "#e6d9b2" });
  dez.position.y = -63;
  const aro = new Group();
  aro.add(dez);
  por(aro, 0, 41, 8);
  lados[0]!.add(nove, aro);
  const lugar = await peca("lugar", 160, 190, 0.8, { tinta: "#efe3c0" });
  por(lugar, 0, -18, 5);
  lados[1]!.add(lugar);

  // O pedido inteiro dá lugar às duas metades dele na hora em que rasga.
  const inteiro = await peca("pedido", 150, 180, 0.76, { linhas: 10, verso: "#e6d9b2" });
  const metades = await Promise.all(["pedido-e", "pedido-d"].map((n) => peca(n, 150, 180, 0.76, { linhas: 10, verso: "#e6d9b2" })));
  grupo.add(inteiro, ...metades);
  const recado = await peca("recado", 104, 74, 0.72, { colunas: 8, verso: "#e6d9b2" });
  grupo.add(recado);
  // A rede é uma tira entre os dois programas, presa uma ponta em cada um.
  const rede = separados ? await Promise.all([0, 1].map(() => tira(100, 19, "#fbf0cf", { colunas: 12, verso: "#d9caa0" }))) : [];
  if (rede.length) grupo.add(...rede);
  const duvida = separados ? await peca("../vivo/nota", 180, 180, 0.42, { linhas: 8, verso: "#c98d4c" }) : undefined;
  if (duvida) grupo.add(duvida);

  const manda = separados ? 0.7 : modular ? 0.35 : 0;
  const pega = 2.5 + (manda && manda + 0.25);
  const rasga = pega + 1.15;
  const volta = rasga + 1.5;
  return {
    grupo, marcos: [0, 2.3, volta - 0.1], fim: volta + (separados ? 1.4 : 1),
    pose(t) {
      pastas.forEach((p, i) => p.levantar(mola(t - 0.15 - i * 0.12)));
      const vira = entre(1.2, 1.85, t) - (separados ? 0 : entre(volta, volta + 0.6, t));
      aro.rotation.x = -174 * grau * vira;
      const k = 0.0008 + 0.007 * Math.sin(vira * Math.PI);
      deformar(dez, (x, y) => { const [r, z] = arco(dez.alta / 2 - y, k); return [x, dez.alta / 2 - r, z]; }, `${k}`);

      // O aviso vai de um lado ao outro: dentro do programa é um pulo; pela rede, demora.
      recado.visible = manda > 0 && t > 2.25 && t < pega + 0.05;
      const anda = entre(2.35, 2.35 + manda + 0.2, t);
      por(recado, -X + 2 * X * anda, -6 + (separados ? 24 : 46) * Math.sin(anda * Math.PI), Z + 36);
      recado.rotation.set(-80 * grau * (1 - entre(2.2, 2.45, t)) - 80 * grau * entre(pega - 0.15, pega + 0.05, t), 0, Math.sin(anda * 9) * 0.12);
      vergar(recado, 0.004);

      const sobe = mola(t - pega);
      const chao = noPiso(140);
      const alvo = { x: X, y: chaoY(Z) + alta / 2 - 18, z: Z + 15 };
      metades.forEach((m, i) => {
        const lado = i ? 1 : -1;
        const abre = entre(rasga, rasga + 0.25, t);
        const cai = queda(rasga + 0.15, rasga + 0.75, t);
        const fim = noPiso(150, 1 + i);
        const p = Math.min(1, sobe);
        m.position.set(
          alvo.x - 60 * (1 - p) + lado * abre * 12 + cai * (i ? (separados ? -6 : 34) : separados ? -130 : -96),
          (chao.y + (alvo.y - chao.y) * sobe) * (1 - cai) + fim.y * cai,
          (chao.z + (alvo.z - chao.z) * p + 40 * Math.sin(p * Math.PI) + abre * 14) * (1 - cai) + (fim.z + 46 * Math.sin(cai * Math.PI)) * cai,
        );
        m.rotation.set(chao.giro * (1 - p) * (1 - cai) + fim.giro * cai, 0, -lado * abre * 0.16 - lado * cai * 1.15);
        // Recusado: o papel treme antes de rasgar.
        m.position.x += Math.sin((t - rasga) * 30) * pulso(rasga - 0.4, rasga, t) * 2.5;
        vergar(m, 0.0008 + 0.004 * pulso(rasga, rasga + 0.75, t));
        m.visible = t >= rasga;
      });
      inteiro.visible = t < rasga;
      inteiro.position.copy(metades[0]!.position);
      inteiro.rotation.copy(metades[0]!.rotation);
      vergar(inteiro, 0.0008);

      rede.forEach((f, i) => {
        const lado = i ? 1 : -1;
        const chega = entre(0.9, 1.3, t);
        const parte = mola(t - volta - 0.1);
        por(f, 0, -6, Z + 8);
        f.visible = chega > 0;
        // Cada metade sai da pasta dela: caída, ela pende como fita.
        const desce = (1 - chega) * 1.35 + parte * 1.2 + 0.1;
        const curva = 0.003 + parte * 0.008;
        deformar(f, (x, y) => {
          const [r, z] = arco(50 + x, curva);
          const [c, s] = [Math.cos(desce), Math.sin(desce)];
          return [lado * 86 + -lado * (r * c - y * s), -r * s - y * c, z + i * 14];
        }, `${desce} ${curva}`);
      });
      if (duvida) {
        const cola = mola(t - volta - 0.35);
        duvida.visible = t > volta + 0.35;
        por(duvida, -X + 66, 32 - (1 - cola) * 60, Z + 24 + Math.abs(1 - cola) * 70);
        duvida.rotation.z = (-7 - (1 - cola) * 40) * grau;
        vergar(duvida, 0.004 + Math.abs(1 - cola) * 0.01);
      }
    },
  };
}
