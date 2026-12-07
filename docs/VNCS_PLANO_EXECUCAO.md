# VNCS — execução do plano mestre

Base da auditoria: 40de53f, branch main. O Git remoto confirmou os quatro PRs conhecidos. O estado dos workflows no GitHub não foi consultado.

| Área | Estado e trabalho restante |
| --- | --- |
| Interface | Estilo comum para campos, foco e ações. Design system completo, diálogos próprios e animações seguem pendentes. |
| Operação | Entrada **Apresentar ao vivo** no Início e em Apresentações. Faltam indicadores detalhados de conexão e ensaio físico com três monitores. |
| Letras | Prévia, TXT e Markdown como texto, SRT/VTT, LRC, TTML/XML compatível e UTF-16 com BOM. ZIP em memória no processo principal, com seleção e limites. Seleções múltiplas são concatenadas na ordem do arquivo. |
| Músicas | Biblioteca local, pesquisa, editor e uso em áreas separadas. MusicBrainz fornece metadados. Google abre a pesquisa externa. Categorias adicionais e integração autorizada de letras seguem pendentes. |
| Bíblia | Leitura contínua, seleção inline, pesquisa e navegação por capítulo. A tabela de livros fica recolhida na abertura. A edição fornece referência e texto de cada versículo. Estrutura editorial depende da fonte. Atribuição CC BY 3.0 Brasil preservada. |
| Motion | O Motion Studio abre os ajustes do Sonnet original e mantém o editor de animações de slides em uma área própria. A prévia e o telão usam o mesmo runtime. Outros renderizadores, presets por estilo e redesign global seguem pendentes. Consulte o inventário abaixo. |
| Editor, mídia e cultos | Fluxos preservados. Histórico completo, templates, deduplicação de mídia e refinamentos do roteiro seguem pendentes. |
| Segurança | O novo canal de ZIP é exclusivo da janela do operador. Faltam ensaios de disco cheio, memória/GPU e sessões prolongadas. |
| Mensagens | Boas-vindas, salvamento, adição à biblioteca e erro na abertura com detalhe técnico. Mensagens de inicialização, finalização e conclusão do instalador seguem pendentes. |
| Distribuição | Instalação limpa, atualização e desinstalação com preservação dos dados ainda exigem validação. |

Os termos públicos do Vagalume restringem cópia e transferência de conteúdo. O provedor depende de credencial e autorização para os usos previstos. [API Music](https://www.vagalume.com.br/api-music/) · [Termos](https://www.vagalume.com.br/terms/)

## Validação

- Os testes locais cobrem agrupamento de estrofes, tempos SRT, abertura ZIP em memória, caminho inseguro e limite de tamanho.
- O teste desktop verifica a importação com prévia e os fluxos existentes de projeção.
- Windows 10/11, reconexão física, três monitores e legibilidade no telão exigem ensaio operacional.

## Motion Studio — integração dos originais

O catálogo abaixo foi conferido nos campos `mode` dos arquivos `entry.tsx` do Folia fixado em `a82d000d077e4731427bff895db5dc6b3c3c8c7b`.

| Estado | IDs originais |
| --- | --- |
| Integrado em prévia e telão | `sonnet` |
| Pendente | `cadenza`, `cappella`, `claddagh`, `classic`, `diorama`, `fume`, `hanabi`, `lumiere`, `machi`, `metaphor`, `monet`, `nebbia`, `partita`, `pendolo`, `still`, `tempera`, `tilt` |

Os efeitos locais do Lyrics Studio ficam fora dessa contagem. Mesmo quando o rótulo coincide, o estilo local não corresponde ao código upstream.

O Sonnet expõe movimento da câmera, movimento da tipografia, densidade de elementos gráficos e transições entre cenas. O operador ajusta a prévia e aplica explicitamente à sessão ao vivo. O SQLite guarda os valores para a próxima sessão. Restaurar o padrão remove a personalização e usa `DEFAULT_SONNET_TUNING`. O adaptador chama `setTuning` sobre o canvas existente. O relógio e a linha ao vivo permanecem na sessão principal.

Lumiere e Tempera têm runtimes Pixi próprios no upstream. Tempera também referencia dados de batidas e análise de bateria. Ainda falta fechar as dependências e validar o comportamento manual desses runtimes. Still, Classic e Tilt passam pelo shell compartilhado, que usa camadas de fundo, o registro Folium e a interface do player. Esses contratos precisam ser isolados antes de carregar os componentes originais na projeção.

Validação desta etapa: 33 testes automatizados, build e smoke desktop passaram. O smoke verificou a prévia original, a validação e leitura dos ajustes, a projeção configurada e a restauração com o mesmo canvas. Reconexão física, três monitores e medições prolongadas de GPU seguem pendentes.
