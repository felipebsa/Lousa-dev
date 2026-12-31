/** O mesmo quadradinho de Recorte.astro, para listas que nascem no navegador. */
export function recorte(r: { url: string; titulo: string; desenho?: string; pe: string; texto?: string | { html: string } }) {
  const li = document.createElement("li");
  li.className = "recorte";
  const link = document.createElement("a");
  link.href = r.url;
  if (r.desenho) {
    const img = new Image(72, 72);
    img.src = r.desenho;
    img.alt = "";
    link.append(img);
  }
  const nome = document.createElement("strong");
  nome.textContent = r.titulo;
  link.append(nome);
  if (r.texto) {
    const texto = document.createElement("span");
    if (typeof r.texto === "string") texto.textContent = r.texto;
    else texto.innerHTML = r.texto.html; // o Pagefind escapa o texto e só acrescenta <mark>
    link.append(texto);
  }
  const pe = document.createElement("small");
  pe.textContent = r.pe;
  link.append(pe);
  li.append(link);
  return li;
}
