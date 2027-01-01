/** Qual história cada decisão conta. Decisão nova com cena entra aqui e em i18n/cena-trade-offs.ts. */
import type { Ato } from "./apoio.ts";
import { login } from "./login.ts";
import { pagina } from "./pagina.ts";
import { registros } from "./registros.ts";
import { venda } from "./venda.ts";

export const CENAS: Record<string, (opcao: string, lang: string) => Promise<Ato>> = {
  "astro-ou-react": pagina,
  "monolito-ou-servicos": venda,
  "sessao-ou-jwt": login,
  "colunas-ou-documento": registros,
};
