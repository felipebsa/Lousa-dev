import { dadosExplicacoes } from "../../lib/aprendizado/dadosExplicacoes";
export const GET = async () => Response.json(await dadosExplicacoes("en"));
