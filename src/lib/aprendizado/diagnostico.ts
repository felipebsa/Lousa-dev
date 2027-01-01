/**
 * "Sua pilha": a partir do objetivo, das peças que a pessoa usa e do que ela diz que explica, aponta o que estudar.
 * Funções puras. A lista de peças pode vir do formulário ou, um dia, de outro lugar: daqui para baixo nada muda.
 */
export interface Passo { itens: string[]; ou: string[] }
export interface Mapa {
  pecas: Record<string, { estudar: string[]; serve: string[]; linguagem?: boolean }>;
  /** Por objetivo (id da carreira), na ordem de aprender. */
  caminhos: Record<string, Passo[]>;
}
/** 0: não sei. 1: mais ou menos. 2: explico. */
export type Nota = 0 | 1 | 2;
export interface Pergunta { conceito: string; peca: string }
export interface Falta { passo: number; peca: string; conceito?: string }
export interface Resultado { fracos: (Pergunta & { nota: Nota })[]; faltam: Falta[]; firmes: Pergunta[]; semAula: string[] }

export const MAXIMO = 10;

/** As peças do objetivo vêm antes, na ordem do caminho. */
export function emOrdem(mapa: Mapa, objetivo: string, usa: string[]) {
  const doCaminho = (mapa.caminhos[objetivo] ?? []).flatMap((p) => [...p.itens, ...p.ou]);
  return [...new Set([...doCaminho.filter((id) => usa.includes(id)), ...usa])].filter((id) => mapa.pecas[id]);
}

/** Uma pergunta por peça, depois a segunda de cada uma, até o máximo. O que a pessoa já acertou no site não volta. */
export function perguntas(mapa: Mapa, objetivo: string, usa: string[], sabidos: ReadonlySet<string> = new Set()): Pergunta[] {
  const filas = emOrdem(mapa, objetivo, usa).map((peca) => ({ peca, resto: mapa.pecas[peca]!.estudar.filter((c) => !sabidos.has(c)) }));
  const saida: Pergunta[] = [];
  const vistos = new Set<string>();
  while (saida.length < MAXIMO && filas.some((f) => f.resto.length)) {
    for (const f of filas) {
      let conceito = f.resto.shift();
      while (conceito && vistos.has(conceito)) conceito = f.resto.shift();
      if (!conceito || saida.length >= MAXIMO) continue;
      vistos.add(conceito);
      saida.push({ conceito, peca: f.peca });
    }
  }
  return saida;
}

/** O que falta em um passo do caminho, sem cobrar quem usa outra peça com o mesmo papel. */
export function faltaNoPasso(mapa: Mapa, { itens, ou }: Passo, usa: string[]) {
  const tem = (id: string) => usa.includes(id);
  const trocada = (id: string) => !tem(id) && mapa.pecas[id]!.serve.some((s) => tem(s) && !itens.includes(s));
  return itens.filter((id) => {
    if (tem(id) || trocada(id)) return false;
    // Troca de linguagem: outra das sugeridas, ou a que veio junto com a ferramenta trocada (Spring no lugar do FastAPI traz Java).
    return !(mapa.pecas[id]!.linguagem && (ou.some((o) => mapa.pecas[o]!.linguagem && tem(o)) || itens.some(trocada)));
  });
}

export function analisar(mapa: Mapa, objetivo: string, usa: string[], respostas: Record<string, Nota>, sabidos: ReadonlySet<string> = new Set()): Resultado {
  const com: (Pergunta & { nota: Nota; vez: number })[] = [];
  for (const peca of emOrdem(mapa, objetivo, usa))
    mapa.pecas[peca]!.estudar.forEach((conceito, vez) => {
      // Acertou no site depois de responder: conta como firme.
      const nota = sabidos.has(conceito) ? 2 : respostas[conceito];
      if (nota !== undefined && !com.some((p) => p.conceito === conceito)) com.push({ conceito, peca, nota, vez });
    });
  com.sort((a, b) => a.nota - b.nota || a.vez - b.vez);
  const citados = new Set([...sabidos, ...com.map((p) => p.conceito)]);
  const faltam: Falta[] = [];
  (mapa.caminhos[objetivo] ?? []).forEach((passo, i) => {
    for (const peca of faltaNoPasso(mapa, passo, usa)) {
      if (faltam.some((f) => f.peca === peca)) continue;
      // A mesma aula não aparece em dois lugares do resultado.
      const conceito = mapa.pecas[peca]!.estudar.find((c) => !citados.has(c));
      if (conceito) citados.add(conceito);
      faltam.push({ passo: i, peca, conceito });
    }
  });
  return {
    fracos: com.filter((p) => p.nota < 2),
    faltam,
    firmes: com.filter((p) => p.nota === 2),
    semAula: emOrdem(mapa, objetivo, usa).filter((id) => !mapa.pecas[id]!.estudar.length),
  };
}

export function validarDiagnostico(itens: { id: string; estudar: string[]; serve: string[] }[], pecas: { id: string; linguagem: boolean }[], conceitos: string[], caminhos: Record<string, Passo[]>) {
  const erros: string[] = [];
  const existe = new Set(pecas.map((p) => p.id));
  const linguagens = new Set(pecas.filter((p) => p.linguagem).map((p) => p.id));
  const aulas = new Set(conceitos);
  for (const { id, estudar, serve } of itens) {
    for (const p of [id, ...serve]) if (!existe.has(p)) erros.push(`diagnostico.yaml, ${id}: a peça "${p}" não existe`);
    for (const c of estudar) if (!aulas.has(c)) erros.push(`diagnostico.yaml, ${id}: o conceito "${c}" não existe`);
  }
  // Troca nova em caminhos-stack.yaml sem `serve` aqui faria a página cobrar quem já usa a outra.
  const serve = new Map(itens.map((i) => [i.id, i.serve]));
  for (const [carreira, passos] of Object.entries(caminhos))
    for (const p of passos)
      for (const o of p.ou)
        if (!linguagens.has(o) && !p.itens.some((i) => serve.get(i)?.includes(o))) erros.push(`diagnostico.yaml: em ${carreira}, "${o}" troca com qual peça? Ponha em \`serve\``);
  return erros;
}
