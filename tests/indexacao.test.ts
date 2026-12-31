/** Conteúdo que o Felipe ainda não revisou fica fora dos buscadores. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const PAGINAS = ["PaginaAula", "PaginaConceito", "PaginaPergunta", "PaginaRevisaoCodigo", "PaginaSimulado", "PaginaTradeOff", "algoritmos/PaginaAlgoritmo", "caminhos/Caminho", "projetos/PaginaProjeto", "sistemas/PaginaSistema"];

for (const pagina of PAGINAS)
  test(`${pagina} só entra na busca depois de revisada`, () => {
    const fonte = readFileSync(`src/components/aprendizado/${pagina}.astro`, "utf8");
    assert.match(fonte, /<Aprendizado [^\n]*indexar=\{[^}]*revisado_por_felipe/);
  });
