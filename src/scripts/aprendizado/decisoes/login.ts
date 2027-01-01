/** Sessão ou JWT: a mesma conta é encerrada às 10h, e a porta decide se pergunta ao cabide ou confia no que recebeu. */
import { Group } from "three";
import { cartao, desenrolarDeLado, doisLados, emPe, entre, grau, mola, noPiso, peca, por, pulso, queda, tira, trilha, vergar, type Ato } from "./apoio.ts";

export async function login(opcao: string): Promise<Ato> {
  const sessao = opcao === "sessao";
  const jwt = opcao === "jwt";
  const grupo = await cartao("#77733c", "#cfae7c");

  // Os cabides são o que o servidor guarda.
  const cabides = await peca("cabideiro", 320, 90);
  por(cabides, -135, 135, 7);
  grupo.add(cabides);
  const casacos = await Promise.all(["#8a6a45", "#dd8f43", "#aea878"].map(async (cor) => {
    const gancho = new Group();
    const c = await peca("casaco", 130, 172, 0.67, { tinta: cor, linhas: 6, verso: "#cdbb8c" });
    c.position.y = -51;
    gancho.add(c);
    grupo.add(gancho);
    return { gancho, c };
  }));
  const marca = await doisLados("marca-a", "marca-b", 76, 96, 0.92);
  const meio = new Group();
  marca.position.y = -40;
  meio.add(marca);
  grupo.add(meio);
  casacos[1]!.gancho.visible = sessao || jwt;
  meio.visible = !sessao && !jwt;

  const relogio = await peca("relogio", 130, 130, 0.72);
  por(relogio, 76, 128, 7);
  const ponteiro = new Group();
  const haste = await peca("ponteiro", 20, 66, 0.5);
  haste.position.y = 12;
  ponteiro.add(haste);
  por(ponteiro, 76, 128, 10);
  grupo.add(relogio, ponteiro);

  // A porta: batente preso no piso e a folha presa no batente, à direita.
  const [A, E] = [300 * 0.74, 0.74];
  const batente = new Group();
  const folhaPorta = new Group();
  const madeira = await peca("porta", 128, 262, E * 0.98, { colunas: 8, verso: "#54522a" });
  madeira.position.x = -46;
  por(folhaPorta, 45, -5, 7);
  folhaPorta.add(madeira);
  batente.add(await peca("vao", 180, 300, E), folhaPorta);
  const porta = emPe(batente, A, 212, 30);
  grupo.add(porta);

  // A tira é a pergunta que a porta faz ao cabide. Quem confia na assinatura não pergunta.
  const fio = await tira(276, 22, "#fbf0cf", { colunas: 110, verso: "#d9caa0" });
  por(fio, 2, -24, 7);
  grupo.add(fio);
  fio.visible = !jwt;

  const passe = sessao ? await peca("ficha", 120, 120, 0.84, { linhas: 10, verso: "#b8652a" }) : await peca("cracha", 120, 168, 0.76, { linhas: 12, verso: "#d9caa0" });
  grupo.add(passe);
  const perguntas = jwt ? [] : [1.5, 6.2];
  const abre: [number, number][] = jwt
    ? [[0, 0], [1.55, 0], [2.05, 1], [3, 1], [3.4, 0], [6.3, 0], [6.8, 1]]
    : [[0, 0], [2.35, 0], [2.85, 1], [3.3, 1], [3.7, 0]];

  return {
    grupo, marcos: [0, 3.9, 5.6], retratos: [3.1, 5.5, jwt ? 7.4 : 7.3], fim: jwt ? 7.4 : 8.6,
    pose(t) {
      porta.levantar(mola(t - 0.15));
      const giro = trilha(t, ...abre);
      folhaPorta.rotation.y = giro * 104 * grau;
      ponteiro.rotation.z = -trilha(t, [0, 9], [4, 9], [4.5, 10]) * 30 * grau;

      let fora = 24;
      for (const q of perguntas) fora += 250 * (entre(q, q + 0.5, t) - entre(q + 0.85, q + 1.15, t));
      desenrolarDeLado(fio, fora);

      casacos.forEach(({ gancho, c }, i) => {
        por(gancho, -219 + i * 84, 113, 14 + i * 2);
        gancho.rotation.z = (i - 1) * -1.5 * grau;
        vergar(c, 0.0012);
      });
      // Às 10h o casaco sai do cabide e cai no piso. No segundo login a marca vira de cor.
      const consultado = jwt ? 0 : Math.sin((t - 2) * 14) * pulso(2, 2.5, t) * 7;
      const { gancho, c } = casacos[1]!;
      const solta = entre(4.5, 4.75, t);
      const cai = queda(4.75, 5.25, t);
      const chao = noPiso(128);
      gancho.position.y += solta * 14 - cai * (127 - chao.y - 40);
      gancho.position.z += solta * 62 + cai * (chao.z - 78 - 33);
      gancho.rotation.set(-58 * grau * cai, 0, consultado * grau + cai * 0.4);
      vergar(c, 0.0012 + 0.006 * pulso(4.5, 5.25, t));
      por(meio, -135, 113, 16 + 46 * pulso(4.5, 5.1, t));
      meio.rotation.set(0, entre(4.5, 5.1, t) * Math.PI, (consultado + Math.sin((t - 6.7) * 14) * pulso(6.7, 7.2, t) * 7) * grau);

      // O passe se levanta do piso, espera na porta e volta. Sem login, deita de vez.
      const vai = mola(t - 0.9) * (1 - entre(3.3, 3.8, t)) + mola(t - 5.6) * (jwt ? 1 : 1 - queda(7.5, 8, t));
      const deita = noPiso(120);
      const nega = jwt ? 0 : Math.sin((t - 7.1) * 22) * pulso(7.05, 7.5, t);
      por(passe, 20 + 56 * vai + nega * 6, deita.y + (-52 - deita.y) * vai, deita.z + (112 - deita.z) * vai);
      passe.rotation.set(deita.giro * (1 - Math.min(1.04, vai)), entre(0.45, 1, vai) * Math.PI * 2, nega * 0.06 - 0.25 * (1 - vai));
      vergar(passe, 0.0008 + (jwt ? 0 : 0.007 * pulso(7.3, 8, t)));
    },
  };
}
