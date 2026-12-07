# VNCS 1.00 RC1

Esta é uma versão candidata para ensaio no ambiente da igreja. O aplicativo é Windows x64 e usa o mesmo perfil local da versão 0.02. O instalador não inclui assinatura ou atualização automática.

## Revisão RC2

O instalador mais recente é `release/VNCS 1.00 RC2 Setup.exe`. O editor mantém um rascunho local enquanto o SQLite ainda não confirma a escrita. Após reabrir, use **Recuperar rascunho** para revisar e salvar as alterações. A projeção só publica o conteúdo que corresponde à versão confirmada no banco.

Para validar a RC2, substitua o nome do instalador candidato nos comandos abaixo. Defina `VNCS_TEST_LIVE_SECONDS=60` no ambiente do teste para conferir trocas consecutivas também no conteúdo renderizado.

No ensaio local com duas telas físicas, o telão e o retorno renderizaram corretamente 226 trocas em 60 segundos. Esse ensaio usou dois slides e uma saída de retorno em janela independente.

Um segundo ensaio com imagem, animação e vídeo WebM validou 411 trocas em 120 segundos. O fluxo pela interface de Cultos avançou entre louvor, apresentação, leitura bíblica e encerramento, com o conteúdo conferido no telão e no retorno. Os diálogos nativos de backup e restauração também foram exercitados em outro perfil isolado, com confirmação da cópia anterior.

## Roteiro de ensaio

1. Feche o VNCS anterior e guarde um backup fora da pasta de perfil. Instale `release/VNCS 1.00 RC1 Setup.exe`. O aplicativo deve abrir com o servidor Vite desligado.
2. Em **Biblioteca de mídia**, importe uma imagem, um vídeo e, opcionalmente, um modelo 3D autocontido. Verifique a prévia e organize os ativos na categoria correspondente.
3. Em **Apresentações**, crie dois slides, formate o texto, aplique as mídias, mova um slide e confirme a indicação **Salvo**. Abra o mesmo documento no **Motion Studio**, adicione camada e keyframes e volte para Light. Feche e reabra para confirmar a persistência.
4. Em **Configurações → Monitores**, identifique as telas, atribua operador, telão e retorno, ajuste o retorno e salve. Inicie a apresentação e confirme que atual, próximo e avanço acompanham as janelas. Teste tela preta, pausa, retomada, atalhos, desconexão e reconexão durante um ensaio.
5. Cadastre uma música com verso e refrão e gere slides a partir de uma passagem da Bíblia Livre (BLIVRE). Crie um culto, associe esses conteúdos, reordene os itens e inicie a programação.
6. Encerre a projeção e crie um backup em **Configurações**. Teste restauração num perfil dedicado com `--user-data-dir=<pasta-do-ensaio>`. O aplicativo pedirá um destino para preservar o perfil anterior.

## Alterações de armazenamento

- Migração 3 cria o catálogo de apresentações com documentos JSON de formato 1, datas, ordenação e recursos referenciados pelo ID de mídia.
- Migração 4 cria catálogos de músicas e cultos, incluindo seções, programação e uso recente. Associações são validadas no processo principal.
- Migração 5 cria o catálogo de presets Motion. As preferências persistentes existentes também guardam atribuições, perfil do retorno e atalhos.
- Backups do esquema 2 em diante são validados antes da restauração. O banco copiado recebe as migrações em uma área temporária. A Bíblia Livre é conteúdo de distribuição em `resources/bible/` e está disponível mesmo sem conexão.

## Validação reproduzível

```powershell
npm test
npm run build
npm run test:desktop
npm run dist:win
node tests/windows-installer-smoke.cjs "release/VNCS 0.02 Setup.exe" "release/VNCS 1.00 RC1 Setup.exe"
```

O roteiro do instalador pressupõe uma conta de teste sem instalação registrada do VNCS. Um terceiro argumento com o caminho de um WebM de teste habilita a checagem de vídeo. O ensaio de desktop exercita duas janelas de saída, usando janela comum quando falta uma tela física.

## Conteúdo e dependências externas

A busca local precede a consulta externa na interface. A integração online encaminha somente os campos de metadados dos provedores registrados. A abertura de pesquisa no Google é um caminho manual, sem coleta de páginas pelo VNCS.

- [LRCLIB](https://lrclib.net/docs) documenta busca de metadados sem letras em beta. O acesso público à API não comprova autorização para armazenar ou projetar letras.
- [Lyrics.ovh](https://github.com/NTag/lyrics.ovh#lyrics-sources) agrega fontes. A licença MIT do código não resolve as permissões do conteúdo retornado.
- [Vagalume](https://www.vagalume.com.br/terms/) restringe cópia e distribuição do conteúdo da plataforma. A integração exigiria autorização aplicável ao VNCS.

- [Bíblia Livre, edição de fevereiro de 2018](https://ebible.org/find/details.php?id=porbr2018), licença CC BY 3.0 Brasil. Créditos em [NOTICE.md](../resources/bible/NOTICE.md).
- [MusicBrainz](https://musicbrainz.org/doc/MusicBrainz_API) oferece pesquisa de título e artista para uso não comercial. O VNCS importa metadados com origem. Pesquisa por trecho e importação de letras ficam pendentes de autorização, contrato e credenciais de um provedor como SongSelect/CCLI ou Musixmatch. A biblioteca aceita cadastro manual offline.
- A prévia de modelos usa Three.js e aceita GLB ou glTF com recursos incorporados e OBJ sem materiais externos. A águia atual do dashboard só deve ser alterada quando a revisão solicitada do arquivo for confirmada.

## Aceitação do ambiente de culto

Validar três telas físicas conectadas simultaneamente, retirada e reconexão de cabos, escalas diferentes, Windows 10 e uso prolongado com os arquivos e computadores da igreja. Os ensaios locais não substituem essa validação de operação.
