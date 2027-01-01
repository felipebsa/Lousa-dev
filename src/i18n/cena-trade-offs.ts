/** Textos das cenas de papel das decisões: a mesma situação em cada opção, sempre em três passos. */
import type { Lang } from "./aprendizado";

interface Cena { caso: string; passos: Record<string, [string, string, string]> }
interface Textos { titulo: string; escolher: string; passos: string; deNovo: string; cenas: Record<string, Cena> }

export const cenaTradeOffs: Record<Lang, Textos> = {
  pt: {
    titulo: "Veja acontecer",
    escolher: "Escolher a opção",
    passos: "Passos da cena",
    deNovo: "Ver de novo",
    cenas: {
      "astro-ou-react": {
        caso: "Uma pessoa abre a página e clica em um botão.",
        passos: {
          astro: ["A página chega pronta. Já dá para ler.", "Nenhum JavaScript foi baixado.", "O clique não muda nada, até você escrever o código dele."],
          ilhas: ["O texto chega pronto. Falta só um pedaço.", "O React vem depois, para esse pedaço.", "O clique muda o pedaço. O resto da página nem participa."],
          react: ["Sem renderizar no servidor, a página chega vazia.", "O navegador baixa o React e monta a tela.", "Um clique muda o dado, e as três partes mudam juntas."],
        },
      },
      "monolito-ou-servicos": {
        caso: "Uma venda tira um item do estoque, e o pedido falha logo depois.",
        passos: {
          monolito: ["O estoque baixa de 10 para 9.", "O pedido falha na hora de gravar.", "É uma transação só: o banco desfaz tudo, e o estoque volta a 10."],
          modular: ["O módulo de estoque baixa de 10 para 9.", "Ele chama o módulo de pedidos, que falha.", "Ainda é um programa e uma transação: o estoque volta a 10."],
          servicos: ["O serviço de estoque baixa de 10 para 9 e confirma.", "O aviso cruza a rede, e o outro serviço falha.", "O estoque fica em 9. Devolver o item é código seu."],
        },
      },
      "sessao-ou-jwt": {
        caso: "Às 10h, a conta de uma pessoa é encerrada. Ela tenta entrar de novo.",
        passos: {
          sessao: ["A pessoa mostra a ficha 47. O servidor olha o cabide 47 e abre.", "Às 10h, tiram o casaco do cabide.", "A ficha é a mesma, mas o cabide está vazio. A porta não abre."],
          jwt: ["O crachá é assinado. A porta confere a assinatura e abre, sem perguntar a ninguém.", "Às 10h, tiram o casaco do cabide. O crachá não fica sabendo.", "A porta abre de novo. O crachá vale até vencer."],
          "jwt-conferido": ["O crachá tem uma marca. A porta compara com a marca da conta e abre.", "Às 10h, a marca da conta muda de cor.", "As marcas não batem mais. A porta não abre."],
        },
      },
      "colunas-ou-documento": {
        caso: "Chegam três registros, e em um deles o total veio escrito “dez”.",
        passos: {
          colunas: ["Os totais 120 e 80 são números. O banco aceita.", "“dez” não é número. O banco recusa na hora.", "A soma fecha: 200."],
          misto: ["O total tem coluna própria, e o banco confere.", "O que varia entra no documento ao lado, cada um do seu jeito.", "“dez” continua recusado na coluna. No documento, ninguém confere."],
          documento: ["Os totais 120 e 80 entram.", "“dez” entra também. Ninguém conferiu.", "O erro só aparece na hora de somar, para outra pessoa."],
        },
      },
    },
  },
  en: {
    titulo: "Watch it happen",
    escolher: "Choose the option",
    passos: "Steps of the scene",
    deNovo: "Watch again",
    cenas: {
      "astro-ou-react": {
        caso: "Someone opens the page and clicks a button.",
        passos: {
          astro: ["The page arrives ready. You can read it already.", "No JavaScript was downloaded.", "The click changes nothing until you write the code for it."],
          ilhas: ["The text arrives ready. Only one part is missing.", "React comes later, for that part.", "The click changes that part. The rest of the page isn't involved."],
          react: ["With no server rendering, the page arrives empty.", "The browser downloads React and builds the screen.", "One click changes the data, and all three parts change together."],
        },
      },
      "monolito-ou-servicos": {
        caso: "A sale takes one item from stock, and the order fails right after.",
        passos: {
          monolito: ["Stock goes from 10 to 9.", "The order fails as it is saved.", "It's a single transaction: the database undoes it all, and stock is 10 again."],
          modular: ["The stock module goes from 10 to 9.", "It calls the orders module, which fails.", "Still one program and one transaction: stock is 10 again."],
          servicos: ["The stock service goes from 10 to 9 and commits.", "The message crosses the network, and the other service fails.", "Stock stays at 9. Giving the item back is your code."],
        },
      },
      "sessao-ou-jwt": {
        caso: "At 10 o'clock, someone's account is closed. They try to get in again.",
        passos: {
          sessao: ["The person shows ticket 47. The server looks at hook 47 and opens.", "At 10, the coat is taken off the hook.", "Same ticket, but the hook is empty. The door stays shut."],
          jwt: ["The badge is signed. The door checks the signature and opens, asking nobody.", "At 10, the coat is taken off the hook. The badge never hears about it.", "The door opens again. The badge is valid until it expires."],
          "jwt-conferido": ["The badge carries a mark. The door compares it with the account's mark and opens.", "At 10, the account's mark changes colour.", "The marks no longer match. The door stays shut."],
        },
      },
      "colunas-ou-documento": {
        caso: "Three records arrive, and in one of them the total was typed as “ten”.",
        passos: {
          colunas: ["The totals 120 and 80 are numbers. The database accepts them.", "“ten” isn't a number. The database refuses it on the spot.", "The sum works: 200."],
          misto: ["The total has its own column, and the database checks it.", "Whatever varies goes in the document beside it, in any shape.", "“ten” is still refused in the column. In the document, nobody checks."],
          documento: ["The totals 120 and 80 go in.", "“ten” goes in too. Nobody checked.", "The error only shows up when adding, for someone else."],
        },
      },
    },
  },
};
