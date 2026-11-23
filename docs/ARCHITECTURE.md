# Arquitetura técnica

## Auditoria da base

A árvore local está na branch `main`, commit `d3294e3`, acompanhando a referência local `origin/main`. Antes desta documentação, a árvore já tinha alterações no bootstrap Electron, nos scripts e na configuração do Vite. `vite.config.mts`, `PROJECT_CONTEXT.md` e o GLB local estavam fora do índice. A referência remota foi inspecionada pela configuração local.

| Área | Implementação atual | Implicação |
| --- | --- | --- |
| Electron | `electron/main/main.js` em CommonJS, uma janela, isolamento de contexto e integração Node desabilitada | Preservar entradas de dev e build local. Introduzir fronteira privilegiada antes de abrir acesso a dados ou monitores. |
| Vite e TypeScript | `vite.config.mts`, base relativa, porta estrita 5173, TS estrito para renderer e configuração | A verificação atual não cobre o processo principal em JavaScript. O empacotamento deverá incluir qualquer artefato futuro de preload. |
| React e CSS | `src/main.tsx`, `App.tsx` e `styles.css`; navegação em estado local | Extrair módulos à medida que ganharem responsabilidades. Preservar marca, navegação e tema. |
| Recursos | `vncs.png` usado na sidebar e V com anéis no dashboard. Existe `vida_nova_aguia.glb`, de revisão não confirmada | A revisão mais espessa permanece pendente. A composição atual continua disponível. |
| Pastas e testes | `database/`, `engines/`, `resources/`, `styles/`, `themes/` e `tests/` têm marcadores | Definir destinos conforme cada módulo entrar em uso. Ainda faltam testes automatizados de persistência, IPC e projeção. |
| Distribuição | Electron Builder configurado com NSIS | Instalação limpa, atualização e compatibilidade Windows ainda exigem validação. |

Ambiente auditado com Node.js 24.11.1 e npm 11.21.1. Dependências diretas observadas com `npm ls --depth=0` incluem React e React DOM 19.3.1, Electron 45.4.1, Vite 8.3.8, plugin React 6.3.0, TypeScript 7.0.2, tipos React e React DOM 19.3.0, concurrently 10.0.7, wait-on 9.5.1 e Electron Builder 26.18.0.

## Limites entre módulos

| Componente | Responsabilidade proposta |
| --- | --- |
| Renderer de operação | Dashboard, bibliotecas, editores Light e Motion, prévia e controles ao vivo. Mantém o estado transitório do editor. |
| Domínio compartilhado | Tipos e regras para apresentações, slides, camadas, presets e estado ao vivo. Serialização, validação e versionamento. Código reutilizável sem dependência de React ou APIs nativas. |
| Processo principal | Ciclo de vida das janelas, monitores, sessão ao vivo, serviços de arquivos, mídia e persistência. Garante que ações privilegiadas passem por validação. |
| Preload e IPC | Ponte de operações explícitas por contexto de janela. Contratos tipados e validação em runtime dos dados recebidos. |
| Persistência | SQLite, migrações, transações e consultas atrás de repositórios. Arquivos grandes ficam em disco. |
| Biblioteca de músicas | Catálogo local, seções e arranjos. Um serviço de pesquisa no processo principal normaliza respostas de provedores autorizados e valida a importação antes de persistir. |
| Motor e renderização | Resolução de documento e recursos, avaliação temporal no Motion Engine e composição pelo renderer compartilhado entre prévia e janelas de saída. |

Fluxo de edição e persistência: painel React → preload → IPC → serviço no processo principal → repositório SQLite. Fluxo ao vivo: comando do operador → sessão no processo principal → estado versionado para projeção, prévia ao vivo e retorno → avaliação e renderização local em cada janela. O [sistema de apresentação](PRESENTATION_SYSTEM.md) define esse estado.

O processo principal é a autoridade sobre comandos manuais, prazo de avanço, pausa, retomada e saltos entre seções. O temporizador usa o relógio monotônico da sessão. Eventos expirados são conferidos contra a revisão e o slide ativos antes de navegar. O renderer usa o snapshot para exibir a contagem regressiva e mantém a animação sob o relógio de composição.

## Decisões de fundação para múltiplas saídas

- Separar **papel da janela**, **perfil visual** e **atribuição física**. Usar identificadores lógicos como operador, telão e retorno nos contratos e representar destinos como uma coleção extensível. O identificador de monitor do sistema serve à resolução da atribuição e pode mudar. Guardar a preferência junto de informações de identificação disponíveis e pedir confirmação quando a correspondência for ambígua.
- Manter a topologia, as atribuições e o ciclo de vida de cada janela sob controle do processo principal. Preparar a fronteira IPC por papel: o operador envia comandos e configura saídas; telão e retorno recebem snapshots e sinalizam prontidão. Validar janela e frame em cada chamada privilegiada.
- Separar a revisão do conteúdo e o estado sequenciado da sessão dos perfis visuais e da disponibilidade de cada janela. Uma mudança de monitor ou estilo do retorno altera a saída correspondente. A sequência de slides e o relógio permanecem sob a autoridade da sessão.
- Prever preferências persistidas de atribuição e de perfil, com versões e padrões para papéis opcionais. A disponibilidade instantânea das telas e o estado ao vivo pertencem à execução.

Na fundação, essas decisões orientam os limites de janelas, contratos e armazenamento. Enumeração de monitores, janelas de saída, identificação visual, sincronização e recuperação ficam para a etapa de projeção.

## Pesquisa e importação de músicas

O painel envia consultas e seleções por operações IPC específicas. O serviço usa adaptadores com capacidades declaradas de pesquisa por metadados, pesquisa por trecho e importação de letras. Usa endpoints oficiais, com tempo limite, cancelamento e tratamento de cotas e autenticação. A interface recebe resultados normalizados e erros acionáveis. Credenciais ficam fora do renderer e do bundle distribuído. Consultas de trecho são enviadas somente ao provedor habilitado e ficam fora dos logs de diagnóstico.

Na confirmação, validar a proveniência e os direitos de uso, buscar duplicatas por provedor e ID externo e persistir a seleção em uma transação. Registrar título, artista ou ministério, identificador externo, fonte e, quando aplicável, créditos, atribuição e permissões da letra. Letras importadas e organizadas em seções devem permanecer disponíveis offline dentro das permissões confirmadas. Limitar a integração a APIs, exportações ou fontes autorizadas.

| Candidato | Avaliação preliminar |
| --- | --- |
| MusicBrainz | Candidato a pesquisa de metadados por título e artista. Avaliar cobertura de ministérios e repertório brasileiro, selecionar campos autorizados e respeitar os limites do serviço. [Busca](https://musicbrainz.org/doc/MusicBrainz_API/Search), [licença de dados](https://musicbrainz.org/doc/About/Data_License) e [limites](https://musicbrainz.org/doc/MusicBrainz_API/Rate_Limiting). |
| SongSelect/CCLI | Candidato prioritário a letras de repertório de igreja. A documentação descreve pesquisa por letra e integração com software de apresentação. Confirmar elegibilidade da integração, cobertura no Brasil, acesso da igreja, armazenamento offline, projeção, atribuição e eventuais obrigações de reporte. [SongSelect](https://ccli.com/global/about/songselect) e [recursos de pesquisa e integração](https://ccli.com/songselect). |
| Musixmatch | Candidato alternativo com API oficial para pesquisa e letras. Confirmar pesquisa por trecho, condições comerciais, cobertura e autorização para persistência e projeção antes de considerar a adoção. [SDK oficial](https://github.com/musixmatch/musixmatch-sdk). |

A seleção do provedor fica para a etapa 9. Avaliar separadamente disponibilidade da API, direito de integração e permissão para cada uso do conteúdo.

## Fronteira desktop e armazenamento

- Manter `contextIsolation: true` e `nodeIntegration: false`, habilitar explicitamente sandbox onde compatível e aplicar política de conteúdo compatível com dev e build. Restringir navegação, abertura de janelas e permissões conforme a função de cada janela.
- Expor operações nomeadas pelo `contextBridge` com assinaturas específicas. Validar payload, janela remetente e frame autorizado antes de acessar dados. As janelas de saída recebem estado e sinalizam prontidão dentro de suas permissões. Assinaturas de eventos devem devolver função de cancelamento.
- Guardar a base no diretório de dados do usuário. Aplicar migrações em sequência, transações para gravações relacionadas, chaves estrangeiras e queries parametrizadas. Prever backup antes de migrações incompatíveis e verificar restauração.
- Separar versão de esquema SQLite da versão do documento de apresentação. Preservar mídia por IDs estáveis e metadados no banco. Nomes e caminhos permitidos são resolvidos no processo principal, inclusive para recursos exibidos na projeção.
- Manter a inicialização CommonJS durante a fundação. Se o preload ou os contratos exigirem compilação, o build deve gerar os artefatos antes do empacotamento e incluir uma verificação de abertura no Windows.

## Dependências por necessidade

Manter a base instalada. Na etapa 2, avaliar `node:sqlite` no runtime do Electron e no pacote Windows. Se os testes indicarem necessidade de outro driver, escolher pela compatibilidade, manutenção e custo de distribuição. Um driver com binding nativo exige validação adicional de ABI e empacotamento. Começar a renderização com tecnologias web e medir antes de incorporar PixiJS. Three.js entra quando houver um caso 3D validado, incluindo a águia com o GLB correto. Framer Motion pode servir à animação da interface e deve manter independência do relógio de apresentação. Definir ferramentas de teste com os primeiros contratos executáveis.

## Riscos e validação

- **Sincronização e lentidão da interface** — manter uma referência temporal compartilhada e evitar IPC por quadro. Medir desvio entre janelas e testar recarga de uma saída.
- **Monitores e DPI** — testar conexão, desconexão, alteração de escala e recuperação explícita. Registrar comportamento em Windows 10 e 11.
- **Codecs e memória** — testar arquivos reais, pré-carregar de forma limitada e descarregar recursos fora do conjunto ativo.
- **Atualização e dados locais** — testar migrações, rollback de transações, backup e restauração antes de oferecer atualização ao público.
- **Distribuição de conteúdo** — verificar direitos de fontes, mídias e traduções. Verificar licença antes de qualquer eventual reutilização externa.

Veja os [critérios do roadmap](ROADMAP.md) e o [contrato temporal](MOTION_ENGINE.md).
