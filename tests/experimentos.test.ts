/** A saída publicada nas páginas é a que o programa imprime de verdade. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

// `sqlite_errorname` existe a partir do Python 3.11.
const python = ["python3", "python"].find((p) => spawnSync(p, ["-c", "import sys; sys.exit(sys.version_info < (3, 11))"]).status === 0);
if (process.env.CI) assert.ok(python, "o CI precisa de Python 3.11 ou mais novo");

for (const [programa, pagina] of [["sqlite_wal.py", "sistemas/sqlite"], ["git_push.py", "sistemas/git"], ["gravar_depois.py", "sistemas/lichess"], ["excalidraw_desempate.mjs", "sistemas/excalidraw"], ["cupom_dois_jeitos.py", "trade-offs/simples-ou-pronto-para-crescer"]] as const) {
  test(`experimentos/${programa} imprime o que está nas duas páginas`, { skip: programa.endsWith(".py") && !python && "sem Python 3.11" }, () => {
    const arquivo = `experimentos/${programa}`;
    const comando: [string, string[]] = programa.endsWith(".mjs") ? [process.execPath, [arquivo]] : [python!, ["-X", "utf8", arquivo]];
    const r = spawnSync(...comando, { encoding: "utf8", timeout: 30_000 });
    assert.equal(r.status, 0, r.stderr);
    const saida = r.stdout.replaceAll("\r\n", "\n");
    for (const l of ["pt", "en"]) {
      const texto = readFileSync(`src/content/aprendizado/${pagina}/${l}.mdx`, "utf8").replaceAll("\r\n", "\n");
      assert.ok(texto.includes("```text\n" + saida + "```"), `${l}.mdx está diferente da saída do programa`);
    }
  });
}
