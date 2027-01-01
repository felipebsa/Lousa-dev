import test from "node:test";
import assert from "node:assert/strict";
import { achar, dicionario, direto, exato, noContexto, nomesRepetidos, normal, proximos, semCurtos } from "../src/scripts/aprendizado/termos.ts";

const v = (id: string, nomes: string[], pergunta = "", resposta = "") => ({ id, nomes: [id.replaceAll("-", " "), ...nomes], pergunta, resposta });
const verbetes = [
  v("n-mais-um", ["N+1", "selectinload"]),
  v("indice", ["index", "Seq Scan"], "O que um índice faz?", "Acha a linha sem ler a tabela inteira."),
  v("indice-composto", ["índice multicoluna"]),
  v("lock", ["FOR UPDATE", "race condition"], "Como não perder uma atualização?", "Trave a linha antes de ler."),
  v("condicao-de-corrida", ["race condition", "trava"]),
  v("transacao", ["commit"]),
  v("cte", ["with"]),
];
const d = dicionario(verbetes);
const ids = (texto: string, comuns = true) => achar(texto, d, comuns).map((a) => a.id);

test("acento, maiúscula e plural não atrapalham", () => {
  assert.equal(normal("Transações"), normal("transacao"));
  assert.equal(normal("imagens"), normal("imagem"));
  assert.equal(normal("tokens"), normal("token"));
  assert.equal(normal("tenant_id"), "tenant_id");
  assert.deepEqual(ids("as TRAVAS e os índices"), ["condicao-de-corrida", "indice"]);
});

test("acha termo dentro de código e com símbolo", () => {
  assert.deepEqual(ids("select(Cliente).options(selectinload(Cliente.carros))"), ["n-mais-um"]);
  assert.deepEqual(ids("É o N+1."), ["n-mais-um"]);
  assert.deepEqual(ids("SELECT ... FOR UPDATE"), ["lock"]);
});

test("o nome mais comprido ganha, e o texto volta como foi escrito", () => {
  const texto = "Um Índice composto ajuda";
  const [a] = achar(texto, d);
  assert.equal(a!.id, "indice-composto");
  assert.equal(texto.slice(a!.inicio, a!.fim), "Índice composto");
});

test("nome de dois conceitos fica com o que o tem como nome principal", () => {
  assert.deepEqual(ids("race conditions"), ["condicao-de-corrida"]);
});

test("a nota da página vence o conceito", () => {
  const com = dicionario([{ id: "nota:0", nomes: ["trava"], pergunta: "", resposta: "" }, ...verbetes]);
  assert.equal(achar("trava", com)[0]!.id, "nota:0");
});

test("pontuação entre as palavras separa os termos", () => {
  assert.deepEqual(ids("um índice, composto por duas partes"), ["indice"]);
});

test("palavra comum abre quando selecionada, mas não é marcada no texto", () => {
  assert.deepEqual(ids("with"), ["cte"]);
  assert.deepEqual(ids("with a lock", false), ["lock"]);
});

test("frase inteira vira lista de termos; termo com pouco em volta abre direto", () => {
  const abre = (t: string) => direto(t, achar(t, d))?.id;
  assert.equal(abre("trava"), "condicao-de-corrida");
  assert.equal(abre("com a trava"), "condicao-de-corrida");
  assert.equal(abre("Repare que a trava cobre a leitura e a gravação"), undefined);
  assert.equal(abre("trava e transação"), undefined);
});

test("os próximos são os da página e os que têm palavras raras em comum, nunca um chute", () => {
  assert.deepEqual(proximos("viram o imóvel livre", verbetes), []);
  assert.deepEqual(proximos("viram o imóvel livre", verbetes, new Set(["lock"])), ["lock"]);
  const muitos = [...verbetes, ...Array.from({ length: 300 }, (_, i) => v(`x${i}`, [], "Outra coisa", "Sem relação"))];
  assert.equal(proximos("ler a tabela inteira", muitos)[0], "indice");
});

test("token é o do login em página de login e o da IA em página de IA", () => {
  const dois = [v("token", ["tokenização"], "", ""), v("sessao-e-token", ["JWT", "sessão"], "", "")];
  const dono = (pagina: string) => achar("o token", dicionario(noContexto(dois, pagina)))[0]?.id;
  assert.equal(dono("Login com sessão ou com JWT?"), "sessao-e-token");
  assert.equal(dono("O custo de uma LLM por pedido"), "token");
  assert.equal(dono("O que o modelo lê: a tokenização"), "token");
  assert.equal(dono("Guardar um segredo no servidor"), undefined);
});

test("nome de dois sentidos segue o assunto da página", () => {
  const itens = [v("transacao", ["commit"]), v("git-commit-ramo-e-head", ["HEAD"]), v("grade-em-colunas", ["colunas"]), v("coluna", ["coluna"])];
  const dono = (termo: string, pagina: string) => achar(termo, dicionario(noContexto(itens, pagina)))[0]?.id;
  assert.equal(dono("commit", "Rode git commit no ramo"), "git-commit-ramo-e-head");
  assert.equal(dono("commit", "A transação termina no commit"), "transacao");
  assert.equal(dono("colunas", "CSS grid com três colunas"), "grade-em-colunas");
  assert.equal(dono("colunas", "Duas colunas da tabela em SQL"), "coluna");
});

test("letra sozinha só é linguagem quando é o trecho inteiro", () => {
  const itens = [v("linguagem:c", ["C"]), v("linguagem:cpp", ["C++"]), v("linguagem:go", ["Go"])];
  assert.equal(exato("C++", itens)?.id, "linguagem:cpp");
  assert.equal(exato("C", itens)?.id, "linguagem:c");
  assert.equal(exato("c", itens), undefined);
  assert.deepEqual(semCurtos(itens).map((i) => i.nomes.length), [1, 1, 2]);
});

test("palavra que já é nome de conceito é acusada", () => {
  assert.deepEqual(nomesRepetidos([v("transacao", ["junção"])], [{ id: "x", nomes: ["Junções", "novo"] }, { id: "y", nomes: ["novo"] }]), ["Junções", "novo"]);
});
