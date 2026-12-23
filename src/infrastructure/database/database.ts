
import Database from "better-sqlite3";
import { readFileSync } from "node:fs";

export class UserDatabase {
  private readonly db: Database.Database;

  constructor(databasePath: string) {
    this.db = new Database(databasePath);

    this.db.pragma("foreign_keys = ON");
    this.db.pragma("journal_mode = WAL");

    this.migrate();
  }

  private migrate(): void {
    for (const migrationName of [
      "001_create_simulated_users.sql",
      "002_secure_credentials_and_assignments.sql",
    ]) {
      const migration = readFileSync(
        new URL(`./migrations/${migrationName}`, import.meta.url),
        "utf8",
      );
      this.db.exec(migration);
    }
  }

  get connection(): Database.Database {
    return this.db;
  }

  close(): void {
    this.db.close();
  }
}
