# Roadmap de desenvolvimento

A sequência abaixo substitui a numeração do briefing inicial para esta fase. A fundação de abertura do Electron já está na cópia de trabalho. A nova etapa 2 amplia essa base com comunicação segura e armazenamento. Cada etapa exige uma demonstração funcional e a verificação de seus critérios antes de avançar.

| Etapa | Entrega | Dependência | Critérios de conclusão |
| --- | --- | --- | --- |
| 1. Auditoria e planejamento | Inventário da base, diagnóstico e cinco especificações | Cópia local e decisões de produto | Documentos coerentes com a base, com riscos, responsabilidades e critérios registrados. |
| 2. Arquitetura desktop, preload, IPC e armazenamento | Inicialização local, ponte segura, contratos validados e infraestrutura SQLite | Etapa 1 | Dev e build abrem no Windows. Operação real mínima persiste após reinício. Testes cobrem remetente indevido, dados inválidos, migração e falha transacional. Um pacote de teste confirma o carregamento do preload e do SQLite. |
| 3. Modelo e gerenciamento de apresentações | Documento versionado, repositório, políticas de avanço e fluxo básico de edição | Etapa 2 | Criar, abrir, editar, duplicar, remover e reordenar slides. Persistir padrões e regras individuais, rejeitar durações inválidas e validar a leitura de documentos anteriores. |
| 4. Sistema central e projeção | Sessão ao vivo, prévia, janelas de operador, telão e retorno, tela de configuração de monitores e controle de avanço | Etapa 3 | Validar três monitores simultâneos com conteúdo sincronizado e perfis independentes, identificação, atribuição, teste e reorganização. Verificar operação com uma ou duas telas, desconexão, reconexão e recarga de janelas. Testar avanço manual, automático e personalizado, pausa, retomada, navegação manual durante contagem e descarte de prazos antigos. |
| 5. Light completo | Texto, fundos sólidos, imagem e vídeo, estilos, transições simples e fluxo rápido de projeção | Etapa 4 | Criar e operar offline uma apresentação com os três tipos de fundo. Alterações preservam propriedades avançadas do documento. Validar vídeo, corte e dissolução na saída. |
| 6. Motion Engine | Avaliador, timeline, keyframes, easing, sequenciamento e relógio compartilhado | Etapas 4 e 5 | Testes determinísticos do avaliador, busca temporal, deriva, descarte de frames e interrupção de transições. Prévia e projeção usam o mesmo contrato. |
| 7. Animações e presets | Seis famílias iniciais, estilos reutilizáveis e favoritos | Etapa 6 | Demonstrar ao menos uma variação de cada família. Editar uma cópia preserva o preset original. Favoritos persistem após reinício. |
| 8. Motion Studio | Editor de camadas, timeline, keyframes e prévia | Etapa 7 | Criar composição animada, salvar, reabrir em Light, editar propriedade simples e projetar preservando os efeitos. |
| 9. Músicas, Bíblia e mídia | Catálogos locais, busca, importação autorizada e inserção em apresentações | Etapas 3, 4, 5 e 8 | Cadastrar músicas offline, pesquisar online e importar metadados com fonte. Validar falhas de conexão e permissões de letras. Projetar músicas com padrões próprios e salto direto entre seções repetidas. Inserir passagens autorizadas e tratar mídia ausente. |
| 10. Otimização, testes e instalador | Empacotamento NSIS, revisão de estabilidade e distribuição | Etapas 2 a 9 | Validar instalação, atualização, desinstalação, política de dados, uso offline e sessões prolongadas no Windows 10 e 11. |

## Decisões de passagem

- A etapa 4 pode começar com slides estáticos e corte. A etapa 5 adiciona as transições simples mantendo o mesmo documento e renderer. A etapa 6 amplia o avaliador temporal e verifica a compatibilidade dos documentos das etapas anteriores.
- A fundação considera papéis lógicos, permissões IPC e preferências de saída separadas da sessão. A etapa 4 entrega a operação com três monitores e valida a leitura do retorno no modo atual e no modo atual com próximo. A etapa 6 valida movimento no telão com o retorno em seu perfil de leitura. A etapa 9 valida rótulos e saltos com seções de músicas reais.
- A etapa 5 inclui acesso local a imagem e vídeo para o editor. A biblioteca completa, com organização, busca e reutilização, entra na etapa 9.
- O modelo de avanço e a sessão ao vivo são desenvolvidos nas etapas 3 e 4. A etapa 9 conecta os padrões de música e as ocorrências de seção ao mesmo sistema. A pesquisa por trecho e a importação de letras dependem da capacidade e da autorização verificadas para o provedor. Testar cobertura por título, artista, ministério e trecho, seleção de versões, duplicatas e uso offline após importar.
- A águia é uma tarefa visual condicionada à confirmação de `vida_nova_aguia_3d_mais_grossa.glb`. Com o asset confirmado, agendar integração isolada e verificar transparência, descarte de recursos e preservação da sidebar. Nenhuma etapa funcional depende do modelo.
- O teste de pacote da etapa 2 é uma checagem técnica de carregamento. A etapa 10 valida o instalador final e o ciclo de distribuição.

## Controles de qualidade

Registrar por etapa os arquivos modificados, comandos, resultados, problemas e pendências. Manter a aparência atual enquanto os módulos forem substituídos por fluxos funcionais. Para projeção e Motion, registrar hardware, resolução, escala, mídia, duração de sessão, crescimento de memória, custo por quadro e desvio entre janelas. Definir metas mensuráveis a partir da primeira linha de base. Exercitar também mídia inválida, falta de espaço para gravar, migração interrompida e mudanças de monitor.

## Próxima etapa recomendada

Implementar a etapa 2 como um fluxo vertical pequeno. Confirmar o runtime desktop, validar a opção SQLite no Electron empacotado, criar a primeira migração e expor leitura e gravação de uma preferência local real por um contrato IPC restrito. Testar reinício, argumentos inválidos e rollback antes de introduzir o modelo de apresentações.

Referências internas: [produto](PRODUCT_SPEC.md), [arquitetura](ARCHITECTURE.md), [apresentação](PRESENTATION_SYSTEM.md) e [motor de animações](MOTION_ENGINE.md).
