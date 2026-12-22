# Ambiente "Lisboa": a sede da zntech no Habblaud

Situação: aprovado e implementado (opção 1, duas etapas). Data: 2026-12-22.

## Intenção

Fazer o escritório parecer a sede da zntech, startup de IA em Lisboa: marca nas paredes, salas e móveis nas cores da
empresa e a cidade em volta do prédio, no lugar do gramado genérico.

## Objetivos

- Opção **Ambiente: Padrão / Lisboa** em Configurações › Aparência, salva no navegador.
- Salas, áreas comuns e móveis recoloridos no ambiente Lisboa.
- Exterior de Lisboa, de dia e de noite.
- Logo da zntech no topo, no favicon e na placa da recepção.

## Fora do escopo

- Mudar planta, caminhos, colisões ou a geometria da rua.
- Enviar o ambiente ao Habblaud World. `shared/world/`, `server/world/` e `OfficeTheme` não mudam.
- Mudar a aparência dos prédios de outras pessoas na cena Visita.
- Pôr os logos da zntech no repositório.

O resultado não serve se ficar difícil distinguir as salas, ou se o ambiente Padrão mudar de aparência.

## Abordagens

1. **Ambiente selecionável (recomendada).** Mais arquivos, mas reversível, e os conflitos com o projeto original
   ficam menores.
2. **Substituir o visual padrão.** Menos código, sem volta pela interface e com mais conflitos.
3. **Só cores e logo.** Mais rápido, mas o gramado continua.

## Marca

Fonte: `~/Imagens/logos/zntech/`. Azul-marinho `#00396a`, laranja `#fc8901`, branco `#f8f8f8`.

- Os PNGs originais não têm transparência, e o texto some em tamanho de ícone.
- `logo.png`: só o símbolo do cubo, versão clara (a barra do topo é escura), com fundo transparente e contorno azul-marinho
  (para aparecer também em abas claras).
- `signage.png`: placa redesenhada em pixel art, cubo e "ZNTECH" sobre azul-marinho. A área disponível é de 80×24 px.
- Os dois ficam em `~/.habblaud/brand/` e valem nos dois ambientes.

## Etapa 1: cores, móveis e marca

- Preferência nova `ambience: 'default' | 'lisbon'`, separada de `theme`. Trocar recarrega a página, como já acontece
  com o layout do escritório, porque a paleta é gravada na sala quando ela é criada.
- Dez paletas: azul-marinho, laranja, azulejo, terracota, areia, jacarandá, verde-garrafa, amarelo-bonde, rosa-casario
  e cinza-calçada. Salas abertas não repetem a cor até dez salas. A barra lateral e a gaveta usam a mesma paleta.
- Mesas e cadeiras ganham variantes azul-marinho e laranja. Sofás e poltronas ganham cor de marca.
- Recepção em azul-marinho e laranja; copa e banheiros com azulejo azul e branco; lounge em areia e terracota.

## Etapa 2: exterior

De cima para baixo, na área que já existe:

- **Norte e laterais:** casario pastel com telhado de terracota, jacarandás e oliveiras.
- **Calçadas:** calçada portuguesa, com ondas em preto e branco.
- **Rua:** paralelepípedos e trilhos. O ônibus é repintado como bonde amarelo, sem criar um tipo de veículo.
- **Sul:** margem do Tejo, com veleiros e a Ponte 25 de Abril.
- **Noite:** janelas do casario e luzes da ponte acesas, pelo mapa de luz que já existe.

Animações (água e veleiros) respeitam "reduzir movimento" e a economia de energia. Quadros de Lisboa ficam para depois.

## Convivência com os temas sazonais

Natal e Halloween continuam por cima de Lisboa. No automático, o Natal vale até 26 de dezembro e muda tapetes e
paredes. Para ver as cores puras da zntech antes disso, o tema precisa estar em "Nenhum".

## Verificação

- `npm run typecheck`, `npm test` e `npm run i18n:check`, com textos nas quatro línguas e entrada no `CHANGELOG.md`.
- Testes: preferência inválida cai no padrão; paletas vizinhas diferem; a geometria da rua é igual nos dois ambientes.
- Capturas dos dois ambientes, de dia, de noite e com Natal, no modo de demonstração em outra porta.
- O Habblaud em uso roda do `dist/` deste repositório: compilar e reiniciar só com autorização.

## A cargo de quem implementa

Tons exatos, desenho dos sprites e organização dos arquivos, mantendo o código de Lisboa em módulos próprios.
