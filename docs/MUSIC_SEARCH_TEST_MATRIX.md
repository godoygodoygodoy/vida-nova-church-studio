# Matriz de testes da pesquisa de músicas

| Cenário | Resultado esperado |
| --- | --- |
| Consulta válida | Provedores recebem a consulta já aparada |
| Consulta curta ou vazia | Rejeição antes de qualquer requisição |
| Um provedor indisponível | Resultados dos demais continuam disponíveis |
| Todos indisponíveis | Erro útil para a interface |
| Resultado sem ID, título ou artista | Resultado descartado |
| Mesmo título e artista com acentos diferentes | Uma única ocorrência |
| Provedor retorna muitos resultados | No máximo 30 resultados considerados por provedor |
| Renderer cancela a consulta | Operação interrompida quando o provedor respeita AbortSignal |
| Provedor não retorna array | Resposta tratada como falha do provedor |
| Resposta contém letra | Letra não é propagada pelo contrato de pesquisa |

A suíte automatizada cobre os casos de validação, deduplicação, prioridade e falhas parciais. Os testes de integração HTTP devem usar respostas simuladas, sem depender da disponibilidade dos serviços externos.
