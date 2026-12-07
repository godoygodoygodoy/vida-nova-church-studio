# VNCS — execução do plano mestre

Base da auditoria: 40de53f, branch main. O Git remoto confirmou os quatro PRs conhecidos. O estado dos workflows no GitHub não foi consultado.

| Área | Estado e trabalho restante |
| --- | --- |
| Interface | Estilo comum para campos, foco e ações. Design system completo, diálogos próprios e animações seguem pendentes. |
| Operação | Entrada **Apresentar ao vivo** no Início e em Apresentações. Faltam indicadores detalhados de conexão e ensaio físico com três monitores. |
| Letras | Prévia, TXT e Markdown como texto, SRT/VTT, LRC, TTML/XML compatível e UTF-16 com BOM. ZIP em memória no processo principal, com seleção e limites. Seleções múltiplas são concatenadas na ordem do arquivo. |
| Músicas | Biblioteca local, pesquisa, editor e uso em áreas separadas. MusicBrainz fornece metadados. Google abre a pesquisa externa. Categorias adicionais e integração autorizada de letras seguem pendentes. |
| Bíblia | Leitura contínua, seleção inline, pesquisa e navegação por capítulo. A tabela de livros fica recolhida na abertura. A edição fornece referência e texto de cada versículo. Estrutura editorial depende da fonte. Atribuição CC BY 3.0 Brasil preservada. |
| Motion | Sonnet original em prévia e telão. Controles por estilo, presets Folia e outros renderizadores originais seguem pendentes. |
| Editor, mídia e cultos | Fluxos preservados. Histórico completo, templates, deduplicação de mídia e refinamentos do roteiro seguem pendentes. |
| Segurança | O novo canal de ZIP é exclusivo da janela do operador. Faltam ensaios de disco cheio, memória/GPU e sessões prolongadas. |
| Mensagens | Boas-vindas, salvamento, adição à biblioteca e erro na abertura com detalhe técnico. Mensagens de inicialização, finalização e conclusão do instalador seguem pendentes. |
| Distribuição | Instalação limpa, atualização e desinstalação com preservação dos dados ainda exigem validação. |

Os termos públicos do Vagalume restringem cópia e transferência de conteúdo. O provedor depende de credencial e autorização para os usos previstos. [API Music](https://www.vagalume.com.br/api-music/) · [Termos](https://www.vagalume.com.br/terms/)

## Validação

- Os testes locais cobrem agrupamento de estrofes, tempos SRT, abertura ZIP em memória, caminho inseguro e limite de tamanho.
- O teste desktop verifica a importação com prévia e os fluxos existentes de projeção.
- Windows 10/11, reconexão física, três monitores e legibilidade no telão exigem ensaio operacional.
