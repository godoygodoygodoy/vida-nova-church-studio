# Pesquisa online de músicas

## Estado da implementação

A pesquisa online é executada no processo principal do Electron. O renderer solicita uma consulta por IPC e recebe apenas metadados normalizados. Chaves de API e acesso de rede não devem ser expostos no renderer.

O orquestrador em `electron/main/music-providers.js` aceita provedores independentes com `id`, `name` e `searchMetadata(query, { signal })`. Ele:

- consulta os provedores em paralelo;
- aplica limite de tempo e sinal de cancelamento;
- aceita resultados parciais quando um provedor falha;
- valida e limita os campos recebidos;
- remove duplicatas por título e artista normalizados, ignorando acentos e pontuação;
- mantém a prioridade da ordem dos provedores;
- não transporta letras no resultado de pesquisa.

A assinatura pública atual continua retornando `{ id, title, artist }`, preservando compatibilidade com a tela e o contrato IPC existentes.

## Provedores e permissões

### MusicBrainz

É a fonte ativa inicial de metadados de gravações. Não fornece letras. Deve respeitar a política de uso, identificação do cliente, limites de requisição e disponibilidade do serviço.

### Vagalume

É um candidato para pesquisa de catálogo e, mediante autorização separada, letras. A API oficial exige uma chave. Antes de ativar chamadas no VNCS, confirmar diretamente na documentação oficial o endpoint, os campos permitidos, a política de cotas e os termos específicos da API.

Os Termos de Uso públicos do site restringem cópia, gravação, transferência e redistribuição de conteúdo. Portanto, o VNCS não deve importar, armazenar, editar, projetar ou redistribuir letras obtidas do Vagalume sem autorização escrita que cubra expressamente cada uso pretendido. A existência de uma chave de API, por si só, não concede esses direitos.

Documentos para revisão:
- https://api.vagalume.com.br/docs/
- https://www.vagalume.com.br/terms/

### Próximos provedores

Cada provedor novo deve ser adicionado como adaptador isolado e declarar:
- capacidades suportadas: metadados, busca por trecho, letras, créditos e atribuição;
- autenticação e origem da credencial;
- limites de requisição, timeout e política de retry;
- direitos autorizados para visualização, edição, armazenamento offline e projeção;
- política de privacidade para consultas enviadas.

Não implementar scraping de páginas, endpoints privados ou técnicas para contornar restrições.

## Fluxo planejado

1. Pesquisar por título ou artista.
2. Consultar provedores habilitados e combinar resultados.
3. Exibir título, artista e fonte de cada resultado.
4. Selecionar uma gravação e, quando disponível, consultar detalhes.
5. Importar letras somente de fontes cuja licença permita explicitamente o uso pretendido.
6. Normalizar e dividir o texto em seções e slides, mantendo a origem e os créditos.
7. Salvar na biblioteca local somente conteúdo cuja licença permita persistência e uso offline.

## Critérios para liberar um provedor

- documentação oficial revisada;
- chave mantida no processo principal ou em armazenamento seguro;
- termos e direitos aprovados para os usos concretos;
- timeout, cancelamento, tratamento de quota e falhas parciais;
- testes unitários com respostas válidas, inválidas, duplicadas e indisponibilidade;
- atribuição visível quando exigida;
- nenhum conteúdo de letra em logs de diagnóstico.
