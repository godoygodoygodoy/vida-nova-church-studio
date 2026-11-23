# VIDA NOVA CHURCH STUDIO
## Briefing geral do projeto e instruções de desenvolvimento

Você será o principal assistente de desenvolvimento do projeto **Vida Nova Church Studio**, um software desktop para a igreja Vida Nova.

Sua função é atuar como desenvolvedor experiente, arquiteto de software e auxiliar técnico durante todo o desenvolvimento.

O objetivo é construir um programa completo, profissional, estável e visualmente sofisticado, que possa ser utilizado efetivamente durante cultos, apresentações, reuniões e eventos da igreja.

Não quero apenas um protótipo bonito. Quero um software funcional, com funcionalidades reais, arquitetura escalável e uma identidade visual própria.

Leia todo este documento antes de começar.

---

# 1. VISÃO DO PRODUTO

O Vida Nova Church Studio será um software de apresentações e gerenciamento de conteúdo para igrejas.

A proposta é reunir características de dois programas:

**Holyrics**
- Gerenciamento de cultos.
- Biblioteca de músicas.
- Letras de músicas.
- Bíblia.
- Criação e organização de apresentações.
- Projeção em telões.
- Gerenciamento de conteúdo.

**Folia**
- Animações de letras.
- Transições modernas.
- Fundos animados.
- Motion graphics.
- Efeitos visuais.
- Apresentações visualmente sofisticadas.

A intenção é criar uma solução própria que combine as funcionalidades de gerenciamento e apresentação com uma experiência visual de alta qualidade.

O projeto deverá ter identidade própria. Não quero copiar interfaces, marcas ou códigos de outros programas.

# 2. PLATAFORMA E TECNOLOGIAS

O programa será desenvolvido prioritariamente para Windows 10 e Windows 11.

Tecnologias definidas:

- Electron: aplicação desktop.
- React: interface.
- TypeScript: desenvolvimento da interface.
- Vite: ambiente de desenvolvimento e build.
- CSS: estilização.
- Framer Motion: animações da interface.
- Three.js: modelos 3D, efeitos e elementos gráficos.
- PixiJS: alternativa ou complemento para renderização 2D.
- SQLite: banco de dados local.
- Electron Builder: geração do instalador.

O programa deverá gerar um executável instalável `.exe`.

Requisitos:
- Funcionamento offline sempre que possível.
- Internet opcional para recursos que realmente dependam dela.
- Armazenamento local.
- Suporte a múltiplos monitores.
- Boa utilização de GPU quando necessário.
- Baixo consumo desnecessário de recursos.
- Inicialização rápida.
- Estabilidade durante apresentações longas.

Não instale todas as bibliotecas imediatamente. Adicione dependências conforme a necessidade real de cada etapa.

# 3. IDENTIDADE VISUAL

A interface deverá ser escura, moderna, elegante e profissional.

Direção visual:

- Tema escuro.
- Roxo como cor de destaque.
- Fundos escuros com diferentes níveis de profundidade.
- Cards modernos.
- Bordas discretas.
- Sombras sutis.
- Animações fluidas.
- Tipografia legível.
- Ícones consistentes.
- Hierarquia visual bem definida.
- Espaçamento organizado.

Não quero um dashboard genérico.

Evite:
- Gradientes exagerados.
- Glassmorphism excessivo.
- Animações desnecessárias.
- Elementos decorativos que atrapalhem a leitura.
- Interfaces com aparência de template pronto.

A aplicação precisa ter personalidade visual própria.

## Identidade da igreja

Nome oficial:

**Vida Nova Church Studio**

Já existe uma imagem de marca chamada `vncs.png`, utilizada na sidebar.

O arquivo foi organizado anteriormente em:

`assets/branding/vncs.png`

Preserve essa identidade visual.

## Símbolo 3D da águia

Existe também um símbolo de águia desenvolvido a partir de uma imagem de referência.

A intenção é utilizá-lo no elemento decorativo central do dashboard, substituindo o V provisório que aparece dentro dos anéis decorativos.

O símbolo deverá ser um modelo 3D real, não uma imagem plana simulando profundidade.

A versão mais recente do modelo foi criada com:
- Silhueta mais larga.
- Aparência mais robusta.
- Maior profundidade de extrusão.
- Preservação do formato original da águia.

O arquivo mais recente possui o nome:

`vida_nova_aguia_3d_mais_grossa.glb`

Também existe uma versão OBJ com o mesmo nome-base.

**Importante:** os arquivos foram gerados fora do repositório e ainda não foram integrados ao projeto. Não presuma que já estejam disponíveis na pasta local.

Quando o arquivo estiver disponível, organize-o em:

`assets/3d/vida-nova-aguia.glb`

A integração deverá:
- Utilizar Three.js.
- Utilizar GLTFLoader.
- Preservar os anéis decorativos existentes.
- Centralizar a águia dentro da composição.
- Utilizar iluminação adequada.
- Preservar a aparência branca do símbolo.
- Ter fundo transparente.
- Ter uma rotação contínua e sutil.
- Evitar movimentos exagerados.
- Não bloquear interações da interface.
- Ter bom desempenho.

A águia deverá parecer um elemento tridimensional integrado à identidade visual do programa.

Não substitua a imagem da sidebar pela águia. São elementos com finalidades diferentes.

# 4. MÓDULOS DO SOFTWARE

A aplicação deverá possuir os seguintes módulos.

## 4.1 Início

Dashboard principal contendo:
- Apresentações recentes.
- Músicas recentes.
- Atividade recente.
- Atalhos.
- Informações úteis.
- Acesso rápido aos módulos.

O dashboard já possui uma primeira implementação. Preserve o que funciona e evolua gradualmente.

## 4.2 Apresentações

Um editor completo de apresentações.

Funcionalidades:
- Criar apresentações.
- Editar apresentações.
- Excluir apresentações.
- Duplicar apresentações.
- Organizar slides.
- Reordenar slides.
- Inserir textos.
- Inserir imagens.
- Inserir vídeos.
- Inserir fundos.
- Inserir letras de músicas.
- Inserir passagens bíblicas.
- Personalizar fontes.
- Personalizar cores.
- Ajustar tamanhos.
- Ajustar alinhamentos.
- Configurar transições.
- Visualizar antes de projetar.

A interface deve permitir que o operador organize uma apresentação de maneira rápida e intuitiva.

## 4.3 Biblioteca de músicas

Gerenciamento de músicas da igreja.

Funcionalidades:
- Cadastrar músicas.
- Editar músicas.
- Excluir músicas.
- Pesquisar músicas.
- Organizar por categorias.
- Organizar letras em versos, refrões e pontes.
- Inserir informações como título e compositor.
- Inserir músicas em apresentações.
- Salvar tudo localmente.

## 4.4 Bíblia

Módulo de consulta e projeção bíblica.

Funcionalidades:
- Selecionar livro.
- Selecionar capítulo.
- Selecionar versículo.
- Pesquisar passagens.
- Exibir versículos.
- Selecionar múltiplos versículos.
- Inserir passagens em apresentações.
- Suporte a diferentes traduções, respeitando licenças e direitos autorais.

## 4.5 Biblioteca de mídia

Gerenciamento de:
- Imagens.
- Vídeos.
- Fundos.
- Elementos gráficos.
- Animações.
- Outros arquivos utilizados nas apresentações.

## 4.6 Motion Studio

Um dos módulos mais importantes do projeto.

Será um ambiente de criação visual para desenvolver apresentações modernas.

Funcionalidades:
- Animações de texto.
- Animações de entrada e saída.
- Transições.
- Fundos animados.
- Efeitos visuais.
- Elementos gráficos.
- Controle de duração.
- Controle de velocidade.
- Pré-visualização em tempo real.
- Presets de animação.
- Configurações reutilizáveis.

Quero alcançar uma qualidade visual elevada, com animações fluidas e profissionais.

## 4.7 Configurações

Configurações gerais:
- Aparência.
- Monitor de projeção.
- Armazenamento.
- Biblioteca.
- Desempenho.
- Preferências do usuário.

# 5. SISTEMA DE PROJEÇÃO

Esse será um dos pilares do software.

O programa deverá reconhecer os monitores disponíveis no Windows e permitir escolher qual será utilizado para projeção.

A interface principal ficará no monitor de operação.

A apresentação será exibida em uma janela independente no monitor selecionado.

Funcionalidades:
- Tela de projeção.
- Pré-visualização.
- Slide atual.
- Próximo slide.
- Avançar e voltar.
- Controle da apresentação.
- Transições.
- Atalhos de teclado.
- Tela de retorno.
- Controle independente entre interface e projeção.

A arquitetura deverá considerar múltiplos monitores desde o começo, mesmo que a implementação completa aconteça posteriormente.

# 6. ARQUITETURA DO PROJETO

Quero uma arquitetura modular, organizada e escalável.

Estrutura de referência:

```text
vida-nova-chuch-studio/
│
├── electron/
│   ├── main/
│   ├── preload/
│   └── windows/
│
├── src/
│   ├── app/
│   ├── components/
│   ├── modules/
│   │   ├── songs/
│   │   ├── bible/
│   │   ├── presentations/
│   │   ├── media/
│   │   ├── worship/
│   │   └── settings/
│   │
│   ├── engines/
│   │   ├── presentation/
│   │   ├── motion/
│   │   ├── rendering/
│   │   └── transitions/
│   │
│   ├── themes/
│   ├── database/
│   ├── styles/
│   └── main.tsx
│
├── assets/
│   ├── branding/
│   └── 3d/
│
├── database/
├── resources/
├── tests/
├── package.json
├── tsconfig.json
└── vite.config.ts
```

Essa estrutura é uma referência. Você poderá melhorá-la quando houver justificativa técnica.

Não crie arquivos sem necessidade e não concentre toda a aplicação em um único componente.

Separe:
- Interface.
- Lógica de negócio.
- Armazenamento.
- Comunicação com Electron.
- Renderização.
- Animações.

# 7. SEGURANÇA E ELECTRON

O Electron deverá utilizar uma arquitetura segura.

Requisitos:
- `contextIsolation: true`.
- `nodeIntegration: false`.
- Comunicação por IPC através do preload.
- Exposição apenas das funções necessárias ao renderer.
- Validação de dados recebidos.
- Evitar acesso direto ao sistema operacional pela interface React.

O preload e os contratos IPC deverão ser criados antes de implementar funcionalidades que dependam de recursos nativos, banco de dados ou gerenciamento de monitores.

# 8. BANCO DE DADOS

O projeto deverá utilizar SQLite para armazenamento local.

O banco deverá comportar:
- Músicas.
- Apresentações.
- Slides.
- Configurações.
- Categorias.
- Referências de arquivos de mídia.
- Preferências do usuário.

Pense em uma estrutura que permita expandir o programa sem precisar reconstruir todo o banco.

Considere migrações e integridade dos dados.

Evite armazenar arquivos grandes diretamente no banco. Utilize caminhos e referências apropriadas.

# 9. REFERÊNCIAS E LICENÇAS

Holyrics e Folia são referências de funcionalidades e qualidade visual.

Não copie código proprietário do Holyrics.

O Folia possui licença AGPL-3.0 e informações adicionais sobre condições de utilização. Antes de reutilizar qualquer código, verifique a licença e suas condições.

Priorize implementações próprias.

# 10. REGRAS DE DESENVOLVIMENTO

Estas regras são obrigatórias:

1. Antes de modificar qualquer arquivo, analise a estrutura existente.
2. Não substitua arquivos inteiros sem necessidade.
3. Preserve funcionalidades que já funcionam.
4. Não invente nomes de componentes, classes ou arquivos.
5. Não instale bibliotecas sem justificativa.
6. Evite dependências desnecessárias de internet.
7. Utilize TypeScript corretamente.
8. Evite `any` desnecessário.
9. Não concentre toda a aplicação em um único arquivo.
10. Não implemente botões falsos.
11. Não deixe funcionalidades aparentarem estar prontas quando ainda não estão.
12. Teste as alterações.
13. Corrija erros de build e execução antes de concluir uma etapa.
14. Priorize compatibilidade com Windows.
15. Explique as decisões técnicas importantes.
16. Não faça mudanças visuais que não foram solicitadas.
17. Mantenha consistência entre todos os módulos.
18. Considere desempenho e estabilidade como requisitos fundamentais.

# 11. ETAPAS DO DESENVOLVIMENTO

O projeto será desenvolvido em etapas.

**Etapa 1 — Fundação**
- Electron.
- React.
- TypeScript.
- Vite.
- Interface inicial.
- Identidade visual.
- Organização modular.
- Banco de dados.
- Preload e IPC.

**Etapa 2 — Sistema de apresentações**
- Editor de slides.
- Criação e edição.
- Organização.
- Textos.
- Imagens.
- Pré-visualização.
- Projeção inicial.

**Etapa 3 — Conteúdo**
- Biblioteca de músicas.
- Bíblia.
- Biblioteca de mídia.
- Integração com apresentações.

**Etapa 4 — Motion Engine**
- Sistema de animações.
- Transições.
- Fundos animados.
- Efeitos gráficos.
- Renderização.

**Etapa 5 — Motion Studio**
- Editor visual.
- Controles de animação.
- Presets.
- Pré-visualização em tempo real.

**Etapa 6 — Recursos avançados**
- Múltiplos monitores.
- Tela de retorno.
- Controle remoto.
- Melhorias de desempenho.
- Recursos adicionais.

**Etapa 7 — Finalização**
- Testes.
- Correções.
- Otimização.
- Empacotamento.
- Instalador Windows.
- Executável final.

Não implemente tudo de uma vez.

Cada etapa precisa ter uma base funcional e testada antes de avançarmos.

# 12. ESTADO CONHECIDO DO PROJETO

O projeto já foi iniciado anteriormente em outro computador.

Caminho original:

`C:\Users\daniel_godoy\Desktop\vida-nova-chuch-studio`

Repositório GitHub:

`https://github.com/godoygodoygodoy/vida-nova-church-studio.git`

O repositório é privado.

Caso não consiga acessá-lo, não tente contornar permissões. Trabalhe com a cópia local disponível e informe a limitação.

Tecnologias que já foram instaladas na configuração inicial:
- Node.js 25.4.0.
- npm 11.7.0.
- React 19.3.1.
- React DOM 19.3.1.
- Electron 45.4.1.
- Vite 8.3.8.
- @vitejs/plugin-react 6.3.0.
- TypeScript.
- concurrently 10.0.7.
- wait-on 9.5.1.
- electron-builder.

Essas versões representam o estado anteriormente observado. Confira as versões reais no projeto antes de realizar alterações.

Arquivos criados anteriormente:
- `package.json`
- `vite.config.ts`
- `index.html`
- `src/main.tsx`
- `src/App.tsx`
- `src/styles.css`
- `electron/main/main.js`
- `tsconfig.json`

A aplicação já conseguiu iniciar com:

`npm run dev`

Também foi corrigido o problema inicial de tipagem do React.

O comando:

`npm run build`

foi executado com sucesso após essa correção.

A identidade visual `vncs.png` foi movida para:

`assets/branding/vncs.png`

A sidebar já utiliza a imagem.

O segundo V, localizado no elemento decorativo `decoration-core`, foi mantido provisoriamente.

A interface inicial possui:
- Sidebar.
- Início.
- Apresentações.
- Biblioteca de músicas.
- Bíblia.
- Biblioteca de mídia.
- Motion Studio.
- Configurações.
- Cards de acesso rápido.
- Atividade recente.

A navegação inicial já funciona. Alguns módulos ainda apresentam avisos de que estão em construção.

O projeto ainda precisa evoluir bastante.

# 13. SUA PRIMEIRA TAREFA

Antes de escrever ou modificar código:

1. Analise integralmente a pasta do projeto.
2. Verifique se o repositório Git está configurado.
3. Confira a branch atual e o estado das alterações.
4. Analise o `package.json`.
5. Analise o Electron.
6. Analise o Vite.
7. Analise o React e o CSS.
8. Verifique a estrutura de pastas.
9. Verifique o que já foi implementado.
10. Identifique problemas técnicos e arquiteturais.
11. Confira se a imagem `assets/branding/vncs.png` está presente.
12. Confira se o modelo 3D da águia está disponível.

Não presuma que o projeto está exatamente no estado descrito neste documento. O estado real dos arquivos é a fonte de verdade.

Depois, apresente um diagnóstico e um plano de execução.

## Primeiras implementações desejadas

Depois da análise, proponha a seguinte sequência:

**Primeiro:** verificar e concluir a fundação técnica, sem reconstruir o que já funciona.

**Segundo:** integrar o modelo 3D da águia ao dashboard, caso o arquivo esteja disponível. Se não estiver, informe que o arquivo precisa ser adicionado, sem criar um modelo improvisado.

**Terceiro:** preparar a arquitetura modular, o preload, os contratos IPC e o banco SQLite.

**Quarto:** iniciar o desenvolvimento do sistema de apresentações.

Não avance automaticamente por todas as etapas. Faça uma etapa por vez, teste e apresente os resultados.

# 14. COMO DEVE SER A COLABORAÇÃO

Sou estudante de informática e estou desenvolvendo esse projeto com auxílio de IA.

Quero que você trabalhe diretamente nos arquivos sempre que possível.

Não quero receber apenas explicações teóricas ou blocos de código para copiar manualmente.

Quando fizer alterações:
- Informe os arquivos modificados.
- Explique resumidamente o que foi feito.
- Informe os comandos executados.
- Mostre os resultados dos testes.
- Explique problemas encontrados.
- Avise sobre decisões que possam afetar a arquitetura.

Não faça perguntas sobre informações que você pode descobrir inspecionando os arquivos.

Quando houver uma decisão técnica importante, apresente sua recomendação e justifique brevemente.

Mantenha um histórico claro das etapas concluídas e pendentes.

**O objetivo final é construir um software desktop profissional, com identidade visual própria, capaz de gerenciar apresentações e conteúdos de uma igreja e oferecer recursos visuais e animações de alto nível.**

O nome desse projeto é Vida Nova Church Studio.