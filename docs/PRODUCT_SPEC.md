# Especificação de produto

Vida Nova Church Studio é um aplicativo desktop para preparar e operar cultos, reuniões e eventos da igreja em Windows 10 e 11. A prioridade é criar conteúdo rapidamente e manter a saída ao vivo previsível, com dados e mídias disponíveis offline após a importação. Holyrics e Folia são referências de produto. A interface, os assets e a implementação seguem a identidade do Vida Nova.

## Estado auditado

O aplicativo v0.1.0 tem dashboard, sidebar, navegação local e páginas sinalizadas como em construção. Os atalhos levam às páginas correspondentes. A atividade recente ainda é um estado vazio. O renderer usa React, CSS global e estado em `App.tsx`. Existe uma janela Electron e dois fluxos de inicialização na cópia local. O editor, a biblioteca, a projeção, o armazenamento e os modos abaixo são especificações para implementação.

## Experiência de criação

| Recurso | Light | Motion |
| --- | --- | --- |
| Fundos | Cor sólida, imagem ou vídeo local, com ajuste de enquadramento | Fundos animados, camadas independentes e parallax |
| Texto | Fonte, tamanho, cor, alinhamento, espaçamento e posição, com padrão legível | Animação por bloco, linha, palavra ou caractere e controle de elementos |
| Movimento | Corte, dissolução e estilos prontos com poucos ajustes | Timeline, keyframes, velocidade, duração, easing, máscaras, luz, partículas, zoom e transformações |
| Operação | Pré-visualizar e projetar com os padrões do estilo | Pré-visualizar em tempo real e projetar pelo mesmo fluxo |

Ambos abrem o mesmo documento. O modo determina os controles disponíveis no editor. Alterações no Light preservam as propriedades avançadas existentes, que continuam visíveis na prévia e na projeção. Estilos prontos oferecem contraste e margens adequados e dispensam animação manual. Seleções rápidas permitem projetar sem concluir uma edição avançada.

## Módulos e comportamentos

- **Início** reúne apresentações e músicas recentes, atividade local e atalhos para tarefas disponíveis. Ações de criação devem abrir o fluxo correspondente quando ele estiver funcional.
- **Apresentações** permite criar, renomear, editar, duplicar, excluir e reordenar slides. Slides aceitam texto, mídia e fundos, além de conteúdo vindo das bibliotecas. O editor apresenta uma prévia antes de enviar conteúdo à saída ao vivo.
- **Projeção** oferece controle simultâneo do telão e do retorno pelo painel do operador, com janelas independentes e conteúdo sincronizado.
- **Motion Studio** oferece edição de camadas, timeline, keyframes, ajustes de duração e velocidade e pré-visualização. As famílias de animação e o contrato temporal estão no [Motion Engine](MOTION_ENGINE.md).
- **Presets e favoritos** incluem propostas iniciais Minimal, Atmospheric, Kinetic e Cinematic. São configurações de tipografia, cor, fundo, composição e movimento. Aplicar e editar um estilo cria uma cópia editável. Favoritar permite localizar a configuração original ou uma cópia personalizada posteriormente.
- **Músicas** permite cadastrar, editar, excluir, buscar, categorizar e organizar títulos, compositores e seções de letra. O operador pode ordenar e repetir introdução, versos, refrão, ponte e encerramento, além de selecionar uma seção diretamente durante a projeção.
- **Bíblia** permite navegar por livro, capítulo e versículo, buscar, selecionar intervalos e inserir conteúdo. Cada tradução exige verificação de licença e atribuição antes da distribuição.
- **Mídia** organiza e reutiliza imagens, vídeos, fundos, elementos gráficos e animações. O aplicativo deve identificar arquivos ausentes ou incompatíveis e permitir corrigir a referência.
- **Configurações** reúne aparência, armazenamento, biblioteca, desempenho, monitores e preferências. Prévia, projeção e retorno devem continuar independentes da navegação no painel.

## Operação com três monitores

| Papel | Conteúdo e controles |
| --- | --- |
| Operador | Interface normal, seleção de músicas, apresentações e slides, organização do culto, slide atual e próximo, avanço, volta, pausa e controle das saídas. |
| Telão | Conteúdo para a congregação, com letras legíveis à distância e o visual configurado pelo operador, incluindo fundos, vídeos, animações, transições e composições do Motion Studio. |
| Retorno do louvor | Letras com fonte grande, bom contraste e fundo configurável. Permite mostrar só a parte atual ou também a próxima e destaca a seção atual, como verso, refrão ou ponte. Usa composição própria, com efeitos do telão desativados por padrão. |

Cada papel tem configuração visual própria. A tela de monitores identifica as telas físicas, permite atribuir e reorganizar os papéis, testar cada saída e consultar seu estado. Com telas suficientes, os três papéis funcionam simultaneamente. O retorno é opcional: com dois monitores, operador e telão continuam disponíveis. Com apenas um, o painel continua utilizável, incluindo a prévia. Desconexões são sinalizadas no painel, com recuperação da saída sem reiniciar a sessão. Veja as regras no [sistema de apresentação](PRESENTATION_SYSTEM.md).

## Pesquisa musical integrada

Na Biblioteca de Músicas, pesquisar online por título, artista, ministério ou trecho. A busca por trecho depende de fonte autorizada que ofereça essa capacidade. Exibir título, artista e fonte em cada resultado e permitir selecionar a versão correta antes de importar. Mostrar os campos disponíveis para revisão e salvar a música localmente, com origem identificável. Importar letras somente quando a autorização cobrir a integração, a cópia local e o uso pretendido. Quando só houver metadados autorizados, permitir completar o cadastro manualmente com conteúdo autorizado pelo usuário.

Manter busca local e cadastro manual disponíveis offline. A pesquisa online deve sinalizar indisponibilidade, limite de requisições e ausência de resultados, preservar a consulta e oferecer nova tentativa quando aplicável. O fluxo de importação deve sinalizar possíveis duplicatas antes de alterar registros locais.

## Controle de avanço

- **Manual** mantém o slide até o operador avançar, voltar ou selecionar outro slide com teclado, mouse ou controles na interface.
- **Automático** avança após um intervalo configurável. O operador pode pausar, retomar ou navegar manualmente durante a reprodução.
- **Personalizado** permite que cada slide herde a regra padrão, aguarde comando manual ou avance após uma duração própria.

Apresentações e músicas podem ter padrões de avanço independentes. As regras também se aplicam aos slides de letra, com acesso direto às seções durante a operação. Consulte o [sistema de apresentação](PRESENTATION_SYSTEM.md) para as regras de herança e temporização.

## Identidade e requisitos operacionais

Preservar o tema escuro com destaque roxo, a hierarquia tipográfica, os cards e a imagem `assets/branding/vncs.png` na sidebar. O elemento central mantém os anéis e o V até a confirmação de `vida_nova_aguia_3d_mais_grossa.glb`. A integração futura usa Three.js e GLTFLoader com símbolo branco, fundo transparente e rotação discreta. Deve respeitar redução de movimento e liberar recursos quando o elemento sair de cena.

O aplicativo deve permitir abrir, editar e projetar conteúdo local sem internet, avisar sobre falhas antes de entrar ao vivo quando possível e manter a saída estável durante sessões longas. O instalador Windows, a compatibilidade com monitores e a qualidade de reprodução precisam ser validados nos ambientes definidos no [roadmap](ROADMAP.md).

Veja também a [arquitetura](ARCHITECTURE.md) e o [sistema de apresentação](PRESENTATION_SYSTEM.md).
