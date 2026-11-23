# Armazenamento e distribuição local

## Biblioteca de arquivos

Os recursos distribuídos com o aplicativo ficam em `assets/`. As importações do usuário ficam no perfil do Electron, ao lado de `studio.sqlite`. A biblioteca usa `media/images/`, `media/videos/`, `media/backgrounds/`, `media/models/` e `media/other/`, criadas conforme necessário. Cada registro tem UUID, categoria, nome original, tamanho, SHA-256 e caminho relativo. Arquivos com conteúdo idêntico na mesma categoria compartilham a cópia física. A migração 2 adiciona o catálogo preservando as preferências existentes.

A interface de armazenamento desta fase é a linha de comando. Feche o Studio antes de executar uma operação. Use um diretório pai já existente e destinos novos fora do perfil para os backups.

```powershell
npm run storage -- import images "C:\Midia\fundo.png"
npm run storage -- backup "D:\Backups\VNCS Culto"
npm run storage -- validate "D:\Backups\VNCS Culto"
npm run storage -- restore "D:\Backups\VNCS Culto" "D:\Backups\VNCS Antes da Restauracao"
```

No executável instalado, use `--storage` seguido dos mesmos argumentos. Para testes em outro perfil, passe `--user-data-dir=<pasta>` antes de `--storage`. Use um perfil exclusivo para testes.

## Cópia e recuperação

A cópia usa `VACUUM INTO` para produzir um snapshot SQLite consistente. O pacote é uma pasta com banco, mídias referenciadas e manifesto JSON de versão, tamanhos e hashes. A validação confere esquema, integridade SQLite, catálogo, caminhos e conteúdo. Os hashes detectam alterações nos arquivos e o pacote deve vir de uma fonte confiável.

A restauração valida a cópia, prepara o banco em uma pasta temporária, preserva o perfil anterior em outro backup e copia os novos arquivos antes de substituir o SQLite. Os arquivos antigos permanecem em disco. Espaço livre deve comportar o banco temporário, o backup anterior e a mídia adicional. O catálogo conserva os IDs após a restauração. A versão inicial do formato aceita backups com o esquema atual.

## Instalador Windows

`npm run dist:win` gera o instalador NSIS x64 em `release/` com publicação desabilitada. O nome de distribuição nesta versão é `VNCS 0.02 Setup.exe` e a versão semântica do aplicativo é `0.2.0`. Ao trocar a versão, atualizar o nome de distribuição junto do pacote. O instalador é local, sem assinatura e sem atualizador automático. O `appId` permanece estável e o instalador está configurado para preservar o perfil durante desinstalação.
