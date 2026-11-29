# Integração do Folia ao VNCS

## Decisão técnica

O Folia é um player completo, não uma biblioteca isolada. Seu repositório inclui player, serviços de música, integrações de fontes, backend, interface própria, Electron, dezenas de módulos visuais e dependências que não fazem parte do objetivo do VNCS.

A integração recomendada é reaproveitar a arquitetura e os módulos de letras/visualizadores de forma isolada, preservando no VNCS:
- Electron e o processo principal atual;
- SQLite, IPC e biblioteca de músicas;
- fluxo de culto, apresentações e controles ao vivo;
- gerenciamento dos monitores telão e retorno;
- identidade visual e navegação do VNCS.

Não importar o player, serviços de streaming ou backend do Folia sem necessidade.

## Situação desta primeira etapa

Foi criado um núcleo independente em `src/modules/lyrics`:
- modelo normalizado de linha, palavra, sílaba e grafema;
- parser de LRC, Enhanced LRC, WebVTT e TTML;
- distribuição temporal por grafema com Intl.Segmenter;
- relógio de renderização com requestAnimationFrame;
- catálogo inicial de oito modos visuais com composições CSS diferentes.

Este módulo ainda não está conectado à persistência das músicas nem ao estado de projeção. A integração de ponta a ponta exige acrescentar o documento de letras sincronizadas ao modelo de música, carregar o áudio/relógio de referência e encaminhar o modo escolhido à janela do telão.

## Licença e atribuição

O Folia declara AGPL-3.0 no repositório. Seu README também descreve o projeto como destinado a estudo, intercâmbio técnico e testes não comerciais. Antes de copiar arquivos ou integrar módulos diretamente, revisar os avisos de copyright, dependências e condições aplicáveis ao uso e à distribuição do VNCS.

Esta etapa não copia código-fonte do Folia. Ela implementa interfaces e funcionalidades próprias com base na análise da arquitetura pública. Caso uma próxima etapa incorpore código AGPL, o VNCS deverá cumprir as obrigações correspondentes, inclusive disponibilização do código-fonte correspondente e avisos legais quando houver distribuição de uma obra derivada.

## Referência

- https://github.com/chthollyphile/folia-major
- https://github.com/chthollyphile/folia-major/blob/main/LICENSE
- https://github.com/chthollyphile/folia-major/blob/main/src/components/visualizer/registry.tsx
- https://github.com/chthollyphile/folia-major/blob/main/src/utils/lyrics/graphemeTiming.ts
