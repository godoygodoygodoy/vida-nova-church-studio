# VNCS — execução do plano mestre

Base da auditoria: 40de53f, branch main. O Git remoto confirmou os quatro PRs conhecidos. O estado dos workflows no GitHub não foi consultado.

| Área | Estado e trabalho restante |
| --- | --- |
| Interface | Nova identidade do operador, temas persistidos, paletas editáveis e componentes compartilhados. A validação visual detalhada em diferentes escalas e com leitores de tela segue pendente. |
| Operação | Entrada **Apresentar ao vivo** no Início e em Apresentações. Faltam indicadores detalhados de conexão e ensaio físico com três monitores. |
| Letras | Prévia, TXT e Markdown como texto, SRT/VTT, LRC, TTML/XML compatível e UTF-16 com BOM. ZIP em memória no processo principal, com seleção e limites. Seleções múltiplas são concatenadas na ordem do arquivo. |
| Músicas | Biblioteca local, pesquisa, editor e uso em áreas separadas. MusicBrainz fornece metadados. Google abre a pesquisa externa. Categorias adicionais e integração autorizada de letras seguem pendentes. |
| Bíblia | Leitura contínua, seleção inline, pesquisa e navegação por capítulo. A tabela de livros fica recolhida na abertura. A edição fornece referência e texto de cada versículo. Estrutura editorial depende da fonte. Atribuição CC BY 3.0 Brasil preservada. |
| Motion | O Motion Studio abre os ajustes dos originais Sonnet, Lumiere, Tempera, Still, Classic e Tilt e mantém o editor de animações de slides em uma área própria. Prévia e telão usam as mesmas implementações. Outros renderizadores, presets por estilo e redesign global seguem pendentes. |
| Editor, mídia e cultos | Fluxos preservados. Histórico completo, templates, deduplicação de mídia e refinamentos do roteiro seguem pendentes. |
| Segurança | O novo canal de ZIP é exclusivo da janela do operador. Faltam ensaios de disco cheio, memória/GPU e sessões prolongadas. |
| Mensagens | Boas-vindas, salvamento, adição à biblioteca e erro na abertura com detalhe técnico. Mensagens de inicialização, finalização e conclusão do instalador seguem pendentes. |
| Distribuição | Instalação limpa, atualização e desinstalação com preservação dos dados ainda exigem validação. |

## Identidade visual do operador

A interface usa marfim, areia, azul água e azul profundo. A tela inicial combina títulos editoriais, a águia existente e atalhos organizados em faixa. Apresentações, cultos, músicas, mídia, Bíblia, Motion Studio, Lyrics Studio, operação ao vivo e Configurações usam os mesmos tokens de superfície, ação e contraste.

**Configurações → Aparência** oferece Sistema, Claro e Escuro. Sistema acompanha mudanças de `prefers-color-scheme`. Quatro paletas de referência e os editores HEX/HSL fornecem prévia imediata. Salvar grava os valores da paleta e o modo no SQLite. O contraste é calculado para os papéis de texto, ação e controles. O operador pode restaurar qualquer paleta predefinida ou descartar uma edição.

Os componentes próprios incluem selecionadores com navegação por teclado, confirmação modal, tooltips, controles de cor, interruptores e sliders. As transições de interface respeitam movimento reduzido. Títulos, superfícies e animações de interface são aplicados no contêiner do operador. As saídas de projeção mantêm seus estilos, runtimes e shaders.

**Motion Studio → Cores da projeção** oferece paletas predefinidas e combinações nomeadas por estilo. Os editores HEX/HSL atualizam a prévia. Aplicar persiste a paleta de projeção para o estilo selecionado e atualiza a sessão ativa desse estilo. Restaurar o padrão remove a personalização ativa e mantém as combinações nomeadas. Sonnet, Lumiere, Tempera, Classic e Tilt recebem as quatro cores do tema original. Still mantém o fundo e recebe apenas a cor da letra e da tradução. Os runtimes Pixi recebem a troca de tema no mesmo canvas e com a mesma identidade da música. As preferências da interface do operador usam outro registro.

Os termos públicos do Vagalume restringem cópia e transferência de conteúdo. O provedor depende de credencial e autorização para os usos previstos. [API Music](https://www.vagalume.com.br/api-music/) · [Termos](https://www.vagalume.com.br/terms/)

## Validação

- Os testes locais cobrem agrupamento de estrofes, tempos SRT, abertura ZIP em memória, caminho inseguro e limite de tamanho.
- O teste desktop verifica a importação com prévia e os fluxos existentes de projeção.
- Windows 10/11, reconexão física, três monitores e legibilidade no telão exigem ensaio operacional.

## Motion Studio — integração dos originais

O catálogo abaixo foi conferido nos campos `mode` dos arquivos `entry.tsx` do Folia fixado em `a82d000d077e4731427bff895db5dc6b3c3c8c7b`.

| Estado | IDs originais |
| --- | --- |
| Integrado em prévia e telão | `sonnet`, `lumiere`, `tempera`, `still`, `classic`, `tilt` |
| Pendente | `cadenza`, `cappella`, `claddagh`, `diorama`, `fume`, `hanabi`, `machi`, `metaphor`, `monet`, `nebbia`, `partita`, `pendolo` |

Os efeitos locais do Lyrics Studio ficam fora dessa contagem. Mesmo quando o rótulo coincide, o estilo local não corresponde ao código upstream.

O Sonnet expõe movimento da câmera, movimento da tipografia, densidade de elementos gráficos e transições entre cenas. O operador ajusta a prévia e aplica explicitamente à sessão ao vivo. O SQLite guarda os valores para a próxima sessão. Restaurar o padrão remove a personalização e usa `DEFAULT_SONNET_TUNING`. O adaptador chama `setTuning` sobre o canvas existente. O relógio e a linha ao vivo permanecem na sessão principal.

Lumiere usa o compilador e o runtime Pixi originais do Folia. A ponte fornece o relógio do VNCS e níveis de áudio neutros no modo manual. Os ajustes de intensidade de luz, neblina e escurecimento do fundo passam pelo `setTuning` do upstream e têm registro próprio no SQLite. Na troca de estilo, cada runtime possui seu canvas. O processo principal conserva a sessão, o verso e o estado de pausa.

Tempera usa o compilador e o runtime Pixi originais. O relógio de batidas upstream permanece inativo sem uma faixa vinculada. O lookup de bateria recebe ausência de dados pela ponte manual, limitada aos dois imports do Tempera. Isso conserva o caminho original sem batidas e evita carregar o pipeline de separação de instrumentos do Folia. O modo sincronizado com análise real continua pendente. Os controles de câmera, movimento dos caracteres, marcas nos cantos e transições usam o `setTuning` original e persistem em uma preferência própria.

Still usa sua entrada, componente React e shell originais. O estilo é estático e usa três posições de letra, sem canvas ou animação temporal. A integração mantém o fundo desativado, fornece as portas vazias do player e isola as classes originais compiladas com Tailwind CSS 4.3.3 em Shadow DOM. O host preserva o nó durante os ajustes de escala da letra e da tradução e de visibilidade da tradução. O smoke verifica layout, troca manual, restauração, persistência após reiniciar e as trocas de ida e volta com os três renderizadores Pixi.

Classic e Tilt usam os renderizadores, o shell, o fundo Latent e a composição de legendas originais. O host fornece o relógio VNCS, áudio neutro, a geometria original para player oculto e inserção das regras de transição do Framer Motion no Shadow DOM. Paper Design fornece os shaders WebGL e i18next fornece a tradução da interface auxiliar. Classic expõe rotação das palavras, intensidade da flutuação e espaçamento. Tilt expõe probabilidade de divisão da linha, probabilidade do estilo inclinado e as quatro paletas originais. O smoke verifica alterações sem remontar o canvas, recuperação após reiniciar, quadros animados e as trocas em ambas as direções entre cada novo estilo e os anteriores.

A comparação de Classic e Tilt usa uma montagem independente dos componentes no checkout original do Folia, com a mesma resolução de 1920 × 1080, letra, tradução, tema, áudio neutro e relógio pausado do VNCS. As capturas locais ficam em `release/folia-parity`. A primeira comparação identificou que o tema do VNCS bloqueava a síntese de itálico do Tilt. A correção habilita a síntese apenas na superfície Latent e o smoke cobre essa configuração. As capturas são amostras do comportamento e não comprovam equivalência em todos os quadros.

No Classic, a captura com o Folia iniciado diretamente no tempo alvo não mostrou a palavra ativa que apareceu após a progressão do relógio no VNCS. Ainda é necessário repetir a comparação com a mesma sequência de eventos do relógio antes de atribuir a diferença ao renderizador ou à integração.

Validação desta etapa: 33 testes automatizados, build e smoke desktop com dois monitores. O smoke compara frames do runtime Tempera em execução, verifica atualização no mesmo canvas e recuperação dos ajustes após reiniciar o aplicativo. A sequência Sonnet → Tempera → Lumiere → Tempera → Sonnet verifica as quatro transições em uma sessão manual pausada. A comparação mede a mudança entre frames do VNCS. Uma comparação com uma captura separada do aplicativo Folia ainda não foi feita. Reconexão física, três monitores e medições prolongadas de GPU seguem pendentes.
