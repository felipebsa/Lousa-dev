# Direção visual

O site se chama **Lousa Dev**. O visual é o mesmo em todas as páginas: papel recortado sob uma luz âmbar.

## Visual de papel

**Ideia central:** a decisão fica na superfície e a raiz mostra o que está por baixo. Papel recortado sob uma luz âmbar.

- A base está em `src/styles/aprendizado/papel.css`, as telas desenhadas (Início, Conceito, Revisar) em `papel-telas.css`, e as peças em `public/papel/`. As cores são tokens: mudou `design/tokens.json`, mude `src/styles/tokens.css`.
- **Cores:** papel `#f2e6c4`, tinta `#292817`, oliva escuro `#3b3a20` (botão principal), marrom `#54341a` (rótulos), caramelo `#b8652a` (termo marcado e foco), âmbar `#eaa04e` (trecho aberto). Não há tema escuro.
- **Luz:** um gradiente que multiplica as cores da primeira tela. As folhas de leitura e a explicação ficam acima dele, para o papel continuar claro.
- **Letra:** Familjen Grotesk, de 400 a 700. Código continua em JetBrains Mono.
- **Logo:** `components/aprendizado/Marca.astro`, sempre com textura de giz e de uma cor só. Traço grosso no topo; a versão com "dev" só de 80px de altura para cima.
- **Movimento:** só os desenhos se movem (700 a 800ms). Peça parada pode tremer de leve, devagar; texto nunca. O texto aparece pronto, nunca letra por letra. Quem decide é `data-mov` no `<html>`: a escolha da pessoa no rodapé ou, sem ela, o que o sistema pede. Parado, aparece o estado final. `@keyframes` fica sempre fora de seletor: aninhado, o navegador ignora sem avisar (`tests/estilos.test.ts` confere).
- **Peças:** o mesmo objeto quer dizer sempre a mesma coisa. Chave é pedido, casa é imóvel, cadeado é trava. No máximo cinco tipos por cena.
- **Tela limpa:** um botão principal por tela, o essencial primeiro e o texto longo atrás de "Ler a explicação inteira".
- **Explicação ao lado:** selecionar qualquer trecho, ou tocar num termo marcado, abre uma folha à direita. Ela sobe por baixo no celular e quando o texto não deixa 250px livres. A folha se desdobra ao abrir; o texto dela aparece pronto. O texto principal não sai do lugar, a seleção continua valendo para copiar, e Esc ou um clique fora fecham.
- **Termo marcado:** pontilhado caramelo no texto, traço cheio na cena. Só a primeira vez na página, um por parágrafo. Link continua com traço cheio.

## Telas

- **Início:** a busca no topo, uma decisão em destaque e, para quem já estudou, onde parou. Ao entrar, a logo se escreve em giz, fica um instante e a folha rasga ao meio (uma vez por visita; clique ou tecla pula). Rolando, a raiz desce pelas camadas e a apresentação diz para quem é o site e por quê. Todo número da apresentação tem a fonte ao lado.
- **Papel do Início:** é uma cena 3D (`src/scripts/aprendizado/papel/`) com luz e sombra de verdade: o livro do topo tem lombada, folhas e uma capa em camadas com a árvore recortada, e abre pela lombada, a folha do calendário enrola e é arrancada, o rolo desenrola, o sobrado levanta da dobra como livro pop-up. As poses mudam 12 vezes por segundo, como stop-motion; a rolagem é lisa. Peça nova precisa dobrar, enrolar, virar ou levantar; não entra só deslizando. A raiz é uma imagem só, e um segundo mapa diz quando cada ponto nasce. Sem WebGL ficam as peças paradas.
- **Menu:** no topo, abre uma folha com tudo que existe, nos quatro grupos de `src/lib/aprendizado/menu.ts`. Página nova entra ali.
- **Decisão:** as opções primeiro, o texto longo atrás de um botão. Uma sequência tem cena própria.
- **Conceito:** pergunta e resposta curta na luz, e o texto numa folha clara. O N+1 tem cena com dois lados para comparar; nele, o texto inteiro abre por um botão.
- **Revisar:** uma pergunta por vez em um cartão. A pessoa escreve em linhas de caderno, compara com a explicação e diz se já sabe explicar ou se quer rever outro dia (volta amanhã). "Não lembro" e "Ver alternativas" ficam discretos ao lado do botão. Quem ainda não estudou nada é levado a uma decisão.
- **Stacks:** a pilha de papel no topo é o mapa da página (`src/scripts/aprendizado/pilha.ts` e `pilha-cena.ts`). Uma folha por camada, na mesma cor da faixa rasgada lá embaixo; as cores ficam em `TONS`, na página. Escolher uma carreira levanta as peças do caminho na pilha e deita as outras no painel, e os passos abrem em sanfona. A pilha monta sozinha uma vez e para; depois só se mexe quando a pessoa escolhe ou aponta algo. Nenhuma folha ou peça atravessa outra (`tests/pilha.test.ts` confere). Sem WebGL ficam os nomes das camadas, que levam a cada uma.
- **Sua pilha (`/stacks/sua-pilha`):** três passos curtos e o resultado. A pilha de papel começa vazia e cada peça marcada se levanta nela; na pergunta, a folha da peça sai um pouco. O resultado abre com uma aula só; o resto vem em faixas: firmar, o que falta no caminho e o que já explica. Quem decide é `src/lib/aprendizado/diagnostico.ts`, que só recebe a lista de peças: outra origem, como o GitHub, pode preencher a mesma lista.
- **Logos:** recortes de papel em `public/stacks/recorte/`, com contorno claro e a cor da marca sem mudar. Logo novo sem recorte aparece como veio.
- **Listas e textos:** a luz é mais leve e some aos poucos. Listas de aulas, perguntas, trade-offs, sistemas e seções são quadradinhos de papel recortado (`recortes.css`): corte irregular, canto que dobra quando a pessoa chega perto e canto oliva quando já foi estudado. O texto fica parado.
- **Ver tudo (`/aulas`):** a segunda página inicial, com um botão âmbar no topo e no Início. Traz a busca, onde a pessoa parou, o mapa dos assuntos e uma faixa por assunto, recolhida em duas linhas. Quem já abriu esta página chega direto nela ao voltar ao site; a logo e o link Início continuam abrindo o Início. Tipo novo de conteúdo entra no índice (`dadosComecar.ts`) e em uma faixa, e o build para se algum item ficar sem faixa.
- **Busca:** os mesmos quadradinhos, com o desenho do assunto ou o logo da tecnologia citada no título. Os desenhos ficam em `public/papel/assunto/`; trilha ou página nova precisa do dela, e o build para com o nome do que falta.

- **Cena da decisão ("Veja acontecer"):** as decisões mais conhecidas contam a mesma situação em cada opção, em três passos (`src/scripts/aprendizado/decisoes/`, peças em `public/papel/decisao/`, textos em `src/i18n/cena-trade-offs.ts`). O cartão abre em parede e piso; trocar de opção vira o cartão. Toca uma vez, para, e tocar em um passo leva a cena até ele. A situação sai do texto da própria aula. O objeto mostra o resultado (porta que abre ou não, estoque que volta a 10 ou fica em 9), não enfeita. Cada cena é uma função do tempo, sem memória, e `tests/decisoes.test.ts` confere que nenhum papel atravessa outro e que toda opção tem texto. Mudou a lista de opções de uma decisão com cena, mude a cena junto.

## O que cada coisa quer dizer

| Elemento | Significado | Nunca use para |
| --- | --- | --- |
| Papelão canelado, fechado (classe `.vidro`) | Você ainda não viu o que há atrás | Fundo decorativo |
| Oliva escuro, aceso | O pedido passou por aqui, ou você já estudou | Destacar um item qualquer |
| Folha clara | Está aberto, pode ler | |
| Oliva escuro em botão | A ação principal, uma por tela | Título, enfeite, estado |
| Âmbar em botão | Tocar, avançar ou enviar numa simulação | Outro botão |
| Pêssego | O pedido parou, ou a resposta não é essa | Texto: use como fundo, com `--on-peach` |

## Aula e conceito

- Ordem no conceito: pergunta, resposta curta, o problema e o começo do código.
- Aula com mais de um conceito mostra onde a pessoa está: no computador, no menu ao lado; em tela estreita, numa barra que gruda no topo. O número fica oliva quando o conceito foi estudado.
- `portas: [login, banco]` no `dados.yaml` mostra a linha "No sistema aberto, aparece em". Só para conceito que está mesmo naquela etapa. Design, Git, C++ e a maioria das trilhas ficam sem ela.
- Peça um palpite com `<Palpite pergunta="...">resposta</Palpite>` depois do exemplo, nunca antes de a pessoa conhecer os nomes que a pergunta usa. De um a dois por conceito.

## Figuras e algoritmos animados

- A figura mostra uma coisa mudando de estado. Teste: se der para trocar o desenho por outro e a frase continuar valendo, refaça.
- Dado em repouso: `--surface-sunken`. Dado que está sendo olhado agora: `--primary` com `--on-primary`. Descartado: só contorno, `--border`. Resposta errada ou parada: `--peach`. Achado: `--primary` mais um texto ou símbolo, porque cor sozinha não basta.
- Âmbar em algoritmo só no botão de avançar.
- Antes de um passo importante, a pergunta "o que acontece agora?" com o próximo estado atrás do papelão (classe `.vidro`).
- Caixas retas, sem sombra e sem borda quando a cor do fundo já separa. Setas e fios com 2px, em `currentColor`.
- A linha do código que está rodando ganha o fundo `--primary-soft`.
- Cada trilha tem um objeto próprio com função. Não reaproveite as portas fora do sistema aberto.

## Movimento

- Resposta ao toque: 160ms. Algo que abre ou muda de lugar: 500 a 700ms, com `var(--porta)`.
- Nada se mexe sozinho sem parar em tela de estudo.
- No celular o papelão fica parado. Fora da tela, nenhum desenho roda.
- Com `prefers-reduced-motion`, o estado final aparece direto.

## Antes de pedir revisão

- [ ] 375, 390, 768 e 1440px, sem rolagem para o lado
- [ ] Só com teclado; conteúdo fechado não é lido pelo leitor de tela
- [ ] Sem JavaScript, o texto aparece
- [ ] Uma pessoa de fora diz, pela primeira tela, o que é e o que fazer

## Mapa da trilha

No fim de cada trilha, um pedaço por conceito. Aceso continua sendo só o que a pessoa estudou. O escolhido ganha contorno, os ligados a ele ficam nítidos e os outros recuam. Fio cheio é o que vem antes; fio pontilhado é o que ele abre. As ligações saem de `prerequisitos` nos dados do conceito, e um teste recusa conceito solto ou ligação que dá volta.

### Cena de papel: ritmo, camadas e custo

- O tremor e a brisa ficam em `src/scripts/aprendizado/papel/ritmo.ts`. Uma peça se mexe por vez e, no resto do tempo, tudo descansa. Cada peça de uma cena usa uma vaga diferente, de 0 a 7.
- Papel não atravessa papel. `tests/papel.test.ts` percorre as poses de cada cena, com o ponteiro abrindo e fechando o livro, e aponta onde duas peças se cortam.
- Passe uma `chave` para `deformar`: a folha só é refeita quando ela muda. O palco só desenha quando algo mudou.
- Se a rolagem não acompanha, a cena perde nitidez antes de perder fluidez.
