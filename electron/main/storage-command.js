const { mkdirSync } = require("node:fs");
const { join } = require("node:path");
const { openDatabase } = require("./database");
const { importMedia } = require("./media-library");
const { createBackup, restoreBackup, validateBackup } = require("./storage-backup");

function runStorageCommand(root, [command, ...args]) {
  switch (command) {
    case "import": {
      if (args.length !== 2) break;
      mkdirSync(root, { recursive: true });
      const db = openDatabase(join(root, "studio.sqlite"));
      try {
        return importMedia(db, root, args[0], args[1]);
      } finally {
        db.close();
      }
    }
    case "backup":
      if (args.length !== 1) break;
      mkdirSync(root, { recursive: true });
      return { backup: createBackup(root, args[0]) };
    case "validate":
      if (args.length !== 1) break;
      return { mediaCount: validateBackup(args[0]).media.length };
    case "restore":
      if (args.length !== 2) break;
      mkdirSync(root, { recursive: true });
      return restoreBackup(root, args[0], args[1]);
  }
  throw new Error("Uso: --storage import <categoria> <arquivo> | backup <destino> | validate <backup> | restore <backup> <destino-de-seguranca>");
}

module.exports = { runStorageCommand };
