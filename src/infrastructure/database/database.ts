
import Database from "better-sqlite3";
import { readFileSync } from "node:fs";
import { dirname } from "node:path";
import { mkdirSync } from "node:fs";

export class UserDatabase {
  private readonly db: Database.Database;

  constructor(databasePath: string) {
    if (databasePath !== ":memory:" && dirname(databasePath) !== ".") {
      mkdirSync(dirname(databasePath), { recursive: true });
    }
    this.db = new Database(databasePath);

    this.db.pragma("foreign_keys = ON");
    this.db.pragma("journal_mode = WAL");

    this.migrate();
  }

  private migrate(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name TEXT PRIMARY KEY,
        applied_at TEXT NOT NULL
      )
    `);

    for (const migrationName of [
      "001_create_simulated_users.sql",
      "002_secure_credentials_and_assignments.sql",
      "003_isolation_and_cleanup.sql",
    ]) {
      const applied = this.db.prepare(
        "SELECT 1 FROM schema_migrations WHERE name = ?",
      ).get(migrationName);
      if (applied) continue;

      const migration = readFileSync(
        new URL(`./migrations/${migrationName}`, import.meta.url),
        "utf8",
      );
      this.db.exec(migration);
      this.db.prepare(
        "INSERT INTO schema_migrations (name, applied_at) VALUES (?, ?)",
      ).run(migrationName, new Date().toISOString());
    }
  }

  get connection(): Database.Database {
    return this.db;
  }

  close(): void {
    this.db.close();
  }
}
