# Especificação do Motion Engine

O motor transforma uma composição, um instante de reprodução e um perfil de qualidade em propriedades avaliadas. O mesmo avaliador atende os estilos do Light e as composições do Motion. O renderer desenha o resultado. A consistência visual vem de curvas, durações e cadências reutilizáveis, com uma finalidade clara para cada movimento.

## Modelo temporal

- Tempos e durações do documento são expressos em milissegundos. Cada slide tem sua origem temporal. A entrada do slide começa no instante associado à confirmação do comando ao vivo. A duração de composição controla a timeline. A sessão ao vivo aplica a [política de avanço](PRESENTATION_SYSTEM.md#política-de-avanço), com prazo independente e avanço manual como padrão inicial.
- A timeline organiza clipes por início, duração e velocidade. Eventos podem começar juntos, depender da conclusão de outro clipe ou usar um deslocamento definido. A resolução calcula instantes de início, valida dependências e rejeita ciclos.
- Faixas apontam para uma propriedade de uma camada ou unidade de texto. Keyframes ordenados contêm tempo, valor e easing do segmento de saída. A validação rejeita valores não finitos, tempos repetidos dentro da faixa e combinações incompatíveis. Cada faixa mantém o primeiro valor antes do primeiro keyframe e o último valor após o final.
- A interpolação usa regras por tipo. Posição, escala, rotação, opacidade e desfoque usam valores numéricos com unidade definida. Cor usa um espaço de interpolação documentado e testado. Propriedades discretas usam mudança por passo. A biblioteca começa com linear, aceleração, desaceleração e aceleração/desaceleração, com identificadores estáveis.
- Na primeira implementação, faixas simultâneas para a mesma propriedade são inválidas. Presets que combinam transformações devem fazê-lo em propriedades distintas ou em camadas diferentes. A segmentação de texto preserva a ordem de leitura e a pontuação. Atrasos por unidade são calculados por índice e parâmetros da composição.

## Reprodução e transições

O processo principal fornece o instante de início em uma referência monotônica da sessão. Os renderers estimam o deslocamento para seu relógio local com amostras de ida e volta, verificam a deriva em intervalos e convertem o tempo antes de avaliar a composição. Os frames usam o tempo absoluto convertido. Um frame atrasado pode ser descartado e a reprodução recupera a posição correta na próxima avaliação.

O retorno acompanha os mesmos IDs de slide e seção da sessão ao vivo com seu perfil de leitura. Por padrão, o retorno renderiza texto estático e dispensa os vídeos, efeitos e transições do telão. Uma janela que retome a reprodução usa o snapshot vigente e o instante da sessão.

A transição avalia o slide de saída e o de entrada em uma janela temporal comum. Corte tem duração zero. Dissolução usa progressos complementares; transições avançadas podem combinar máscaras e transformações. Ao terminar, liberar recursos que não pertencem ao conjunto ativo. O [sistema de apresentação](PRESENTATION_SYSTEM.md) define publicação de revisões, avanço rápido e recuperação de janela.

Na prévia, reproduzir, pausar e buscar um tempo usam o mesmo contrato de avaliação. Vídeo segue o relógio da composição com tolerância para decodificação e correção de deriva. O teste de determinismo da avaliação compara valores de propriedades; diferenças de codecs, carregamento ou GPU são aferidas separadamente na renderização.

## Famílias iniciais

| Família | Variações propostas | Parâmetros reutilizáveis |
| --- | --- | --- |
| Fade e Blur | Entrada e saída por opacidade ou desfoque, combinações | Opacidade, raio, duração, curva |
| Kinetic Typography | Entrada por palavra ou caractere, destaque de palavras, linhas em sequência | Unidade, atraso, deslocamento, duração |
| Mask Reveal | Horizontal, vertical, central, por palavra ou linha | Eixo, origem, progresso, suavidade |
| Light Effects | Brilho, passagem de luz, pulso suave | Cor, intensidade, largura, duração |
| Zoom e Parallax | Aproximação e afastamento, profundidade entre camadas | Escala, âncora, amplitudes por camada |
| Slide e Transform | Deslizamento, rotação e outras composições de transformação | Vetor, ângulo, escala, curva |

Cada família registra configuração, valores aceitos e como gerar faixas ou parâmetros de renderização. Presets Minimal, Atmospheric, Kinetic e Cinematic combinam essas definições com fundo, composição e estilo de texto. Aplicar preset cria valores independentes no documento. Favoritos indexam presets sem acoplar suas definições à interface.

## Desempenho e qualidade

Pré-carregar só os recursos necessários para o slide atual, o próximo e a transição. Reutilizar imagens e texturas com limites de memória, suspender tarefas invisíveis e descartar recursos de GPU ao sair da cena. Perfis de qualidade podem reduzir desfoque, partículas e efeitos de luz preservando legibilidade e duração. Efeitos procedurais futuros recebem semente e parâmetros explícitos, com reprodução estável para o mesmo tempo e configuração.

Cobrir por teste interpolação, limites, easing, sequências, ciclos, tempo de busca, determinismo e acionamentos rápidos. Validar também sincronização entre janelas, custo por quadro e crescimento de memória em sessão longa. Antes de escolher limites finais, registrar as medições e o hardware de referência no [roadmap](ROADMAP.md).
