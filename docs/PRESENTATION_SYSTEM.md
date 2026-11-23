# Sistema de apresentações

Esta especificação descreve o sistema a desenvolver a partir das etapas 3 e 4 do [roadmap](ROADMAP.md). Light e Motion compartilham o documento, as regras de edição, a prévia, a sessão ao vivo e o renderer.

## Documento e edição

| Entidade | Conteúdo e regras |
| --- | --- |
| Apresentação | ID estável, título, versão do formato, ordem dos slides, proporção, estilo e política padrão de avanço. |
| Slide | ID, composição, fundo, camadas em ordem de desenho, duração de composição, transição de entrada e regra opcional de avanço. |
| Camada | ID, tipo, conteúdo, enquadramento, estilo e faixas de animação opcionais. Texto, mídia e elementos gráficos usam o mesmo sistema de composição. |
| Referência de mídia | ID resolvido pelo serviço local. Inclui metadados para validar disponibilidade e compatibilidade antes de projetar. |
| Preset | Configuração reutilizável, identificada e versionada. Ao aplicar, os valores são copiados para a composição editável. A origem pode ser mantida para identificação. |

Proporção e posições compõem um espaço lógico comum. A prévia e a saída preservam a proporção e adaptam o enquadramento ao tamanho da janela. Reordenar mantém os IDs. Duplicar gera IDs para os novos documentos e seus elementos internos, retendo referências a mídias reutilizáveis. Salvamentos relacionados ocorrem em transação. Registros de formatos mais novos que o aplicativo deve recusar editar precisam permanecer recuperáveis.

O Light edita um conjunto explícito de propriedades. Cada alteração aplica um patch localizado, preservando camadas e faixas existentes. Ao substituir uma propriedade que tem uma faixa ativa, a interface informa que o valor está automatizado e oferece acesso aos controles do Motion. O Motion manipula a mesma composição, com timeline, camadas e prévia no tempo selecionado. A ida e volta entre modos integra os testes de compatibilidade.

## Política de avanço

| Modo | Regra |
| --- | --- |
| Manual | Aguarda comando via teclado, mouse ou controles do painel. |
| Automático | Usa o intervalo configurado no padrão aplicável. Comandos manuais continuam disponíveis. |
| Personalizado | Cada slide herda o padrão aplicável ou define retenção manual ou duração própria. |

Padrões de apresentação e de música são configuráveis separadamente, com manual como valor inicial. Em Personalizado, uma regra explícita do slide tem prioridade. Sem regra explícita, slides de uma ocorrência musical podem usar o padrão da música. Os demais herdam o padrão do documento. Os intervalos devem ser positivos, finitos e expressos em milissegundos. Documentos sem política persistida usam manual.

Proposta de operação para a primeira versão: o processo principal mantém um único prazo para o slide ativo, contado a partir do fim da transição de entrada. Pausar congela o tempo restante para o avanço e mantém a animação do slide em execução. Retomar usa o tempo restante. Avançar, voltar ou saltar manualmente cancela o prazo anterior e prepara a regra do novo slide. Se a sessão estiver pausada, o novo intervalo aguarda retomada. No último slide, a saída mantém o conteúdo atual. Se o telão ativo perder o monitor, pausar a contagem até retomada explícita. A perda apenas do retorno permite que o telão continue normalmente.

As músicas usam o mesmo fluxo. A ordem de uma música pode repetir seções como refrão ou verso. A revisão publicada associa cada ocorrência de seção ao ID de seu primeiro slide para permitir saltos inequívocos. O salto é um comando de navegação da sessão, aplica a política do destino e mantém a origem da letra e os créditos na composição.

## Prévia e operação ao vivo

1. O operador abre uma apresentação e seleciona um slide na prévia. Seleções e edições podem ocorrer durante a projeção.
2. O painel mostra o monitor escolhido e o estado da saída. Enquanto a janela é preparada, a interface apresenta esse estado ao operador. Após carregar a sessão e os recursos essenciais, a saída sinaliza prontidão.
3. Um comando explícito publica uma revisão da apresentação para a sessão. Durante a projeção, alterações no editor permanecem no rascunho até que o operador publique novamente. A revisão publicada mantém referências de mídia resolvíveis enquanto estiver ativa.
4. O processo principal confirma cada comando e publica um snapshot com ID de sessão, revisão do documento, sequência monotônica, IDs do slide atual, anterior e próximo, ocorrência da seção musical, início temporal, transição e estado do avanço. Esse estado inclui a regra efetiva e o prazo ou tempo restante, conforme esteja ativo ou pausado. A disponibilidade de cada janela é informada separadamente.
5. Cada janela usa a sequência para descartar snapshots antigos. Uma janela recarregada solicita o estado mais recente e se posiciona no tempo correspondente. Nenhum comando de navegação do painel altera a saída sem passar pelo fluxo ao vivo.

Avançar ou voltar fora dos limites mantém o slide atual. O processo principal serializa comandos do operador e eventos de temporização, descartando os prazos associados a revisões ou slides anteriores. Se houver novo comando durante uma transição, a nova transição parte do último slide de destino confirmado. Prévia ao vivo e saída aplicam a mesma regra. Os atalhos atuam nos controles do operador conforme o foco e respeitam edição de texto.

## Janelas e monitores

O processo principal gerencia três janelas com papéis independentes. O operador controla as saídas e acompanha o conteúdo atual e próximo. O telão aplica a composição publicada, com mídia e efeitos. O retorno apresenta texto grande, seção musical e a próxima parte quando configurada, usando um perfil visual próprio. As três janelas compartilham a revisão e a posição ao vivo. Sincronização significa concordar sobre conteúdo e sequência, com uma referência de tempo comum para as saídas que renderizam movimento.

A tela de configuração enumera monitores, mostra atribuições e status, exibe identificação numerada e permite testar e reorganizar as saídas. Testes que substituem temporariamente a imagem ao vivo exigem ação explícita do operador. Impedir atribuição conflitante de duas janelas em tela cheia ao mesmo monitor. Sem terceiro monitor, manter operador e telão disponíveis e apresentar o retorno como opcional.

Ao perder um monitor de saída, suspender apenas a janela afetada e preservar a sessão. Se o monitor do operador desaparecer, trazer o painel a uma área visível de uma tela restante e sinalizar o ocorrido. Na reconexão, atualizar a lista e permitir confirmar a mesma atribuição ou selecionar outra. A saída reaberta solicita o snapshot mais recente e recupera o conteúdo e a posição de reprodução sem reutilizar estados antigos. Erros de mídia aparecem no painel com indicação do slide e recurso. Se uma mídia não essencial falhar durante a sessão, o renderer mantém a composição restante com um fundo de reserva legível.

Validação de aceitação inclui prévia e saída consistentes, operação offline, monitores com escalas diferentes, avanço e retorno pelos atalhos, reconexão, recarga e navegação no painel sem alteração da saída. O [Motion Engine](MOTION_ENGINE.md) detalha a avaliação temporal e a [arquitetura](ARCHITECTURE.md) define os limites entre janelas e serviços.
