/**
 * O ritmo do papel, em um lugar só. Vale para todas as cenas: mudou aqui, mudou no site inteiro.
 * Uma peça se mexe por vez e, entre uma e outra, tudo fica parado.
 */
export const RITMO = {
  /** Poses por segundo, como em stop-motion. */
  poses: 12,
  /** Quanto a peça sai do lugar, em pixels da página, e quanto gira, em radianos. */
  desvio: 0.45,
  giro: 0.0032,
  /** Poses que a peça segura antes de mudar de novo. */
  segura: 3,
  /** Poses que cada peça passa se mexendo, e de quantas em quantas chega a vez dela. */
  vez: 9,
  volta: 96,
  /** Força da brisa que verga o papel. */
  brisa: 0.6,
};
const VAGAS = 8;

const acaso = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };

/** Quanto a peça `vaga` está fora do lugar nesta pose: [x, y, giro]. Cada peça de uma cena usa uma vaga, de 0 a 7. */
export function tremor(vaga: number, passo: number): [number, number, number] {
  const fase = passo - (vaga % VAGAS) * (RITMO.volta / VAGAS);
  const dentro = ((fase % RITMO.volta) + RITMO.volta) % RITMO.volta;
  if (dentro >= RITMO.vez) return [0, 0, 0];
  const n = vaga * 31 + Math.floor(fase / RITMO.segura) * 7.3;
  return [acaso(n) * RITMO.desvio, acaso(n + 3) * RITMO.desvio, acaso(n + 9) * RITMO.giro];
}

/** Uma brisa de dois segundos e meio a cada nove, de 0 a 1 e de volta a 0. No resto do tempo o papel descansa. */
export function brisa(t: number, atraso = 0): number {
  const f = (((t - atraso) % 9) + 9) % 9;
  return t < atraso || f > 2.5 ? 0 : Math.sin((f / 2.5) * Math.PI) ** 2 * RITMO.brisa;
}
