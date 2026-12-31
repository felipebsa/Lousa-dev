/** Menu do topo: fecha com Esc, com um toque fora e quando o foco sai. Sem JavaScript, o <details> abre e fecha sozinho. */
const menu = document.querySelector<HTMLDetailsElement>("[data-menu]");
if (menu) {
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !menu.open) return;
    menu.open = false;
    menu.querySelector("summary")!.focus();
  });
  document.addEventListener("click", (e) => { if (!menu.contains(e.target as Node)) menu.open = false; });
  menu.addEventListener("focusout", (e) => { if (e.relatedTarget && !menu.contains(e.relatedTarget as Node)) menu.open = false; });
  // Link para um ponto da mesma página não recarrega, então o menu precisa sair da frente.
  menu.addEventListener("click", (e) => { if ((e.target as Element).closest("a")) menu.open = false; });
}
export {};
