import { cpSync, mkdirSync } from "node:fs";

mkdirSync("build/infrastructure/database", { recursive: true });
cpSync(
  "src/infrastructure/database/migrations",
  "build/infrastructure/database/migrations",
  { recursive: true },
);
