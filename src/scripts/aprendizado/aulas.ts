/** Filtros da página com todas as aulas. A escolha fica no endereço, para voltar ou mandar o link. */
const pagina = document.querySelector<HTMLElement>("[data-aulas]")!;
const form = pagina.querySelector("form")!;
const contagem = pagina.querySelector<HTMLElement>(".banco-contagem")!;
const nada = pagina.querySelector<HTMLElement>(".aulas-nada")!;
const faixas = [...pagina.querySelectorAll<HTMLElement>("[data-assunto]")].map((el) => ({ el, itens: [...el.querySelectorAll<HTMLElement>("[data-tipo]")] }));

function filtrar() {
  const dados = new FormData(form);
  const [tipo, assunto] = [dados.get("tipo") as string, dados.get("assunto") as string];
  let n = 0;
  for (const { el, itens } of faixas) {
    const certa = !assunto || el.dataset.assunto === assunto;
    let aqui = 0;
    for (const item of itens) {
      item.hidden = Boolean(tipo) && item.dataset.tipo !== tipo;
      if (!item.hidden) aqui++;
    }
    el.hidden = !certa || !aqui;
    if (certa) n += aqui;
  }
  contagem.textContent = n === 1 ? pagina.dataset.um! : pagina.dataset.varios!.replace("{n}", String(n));
  contagem.hidden = !n;
  nada.hidden = n > 0;
  const url = new URL(location.href);
  for (const [nome, valor, padrao] of [["tipo", tipo || "tudo", "aula"], ["assunto", assunto, ""]] as const) {
    if (valor === padrao) url.searchParams.delete(nome);
    else url.searchParams.set(nome, valor);
  }
  history.replaceState(history.state, "", url);
}

const campo = (nome: string) => form.elements.namedItem(nome) as RadioNodeList | HTMLSelectElement;
const escolher = (nome: string, valor: string | null) => {
  if (valor === null) return;
  campo(nome).value = valor === "tudo" ? "" : valor;
};
const pedido = new URL(location.href).searchParams;
escolher("tipo", pedido.get("tipo"));
escolher("assunto", pedido.get("assunto"));
// Endereço com um valor que não existe não pode deixar o campo vazio.
if (!form.querySelector("input:checked")) escolher("tipo", "aula");
const select = campo("assunto") as HTMLSelectElement;
if (select.selectedIndex < 0) select.value = "";
form.addEventListener("change", filtrar);
form.addEventListener("submit", (e) => e.preventDefault());
nada.querySelector("[data-limpar]")!.addEventListener("click", () => {
  escolher("tipo", "aula");
  escolher("assunto", "");
  filtrar();
});
form.hidden = false;
filtrar();
