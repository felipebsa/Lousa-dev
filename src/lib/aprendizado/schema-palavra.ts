/** Explicação curta de uma palavra sem aula própria. Formato em docs/conteudo.md. */
import { z } from "astro/zod";

const nomes = z.array(z.string().min(1)).min(1);
const texto = z.string().min(20).max(320);

export const palavra = z.strictObject({
  nomes: z.strictObject({ pt: nomes, en: nomes }),
  texto: z.strictObject({ pt: texto, en: texto }),
  /** O conceito mais perto dela. Em exercício que o cobra, a aula só aparece depois da tentativa. */
  conceito: z.string().optional(),
  revisado_por_felipe: z.boolean().default(false),
});
