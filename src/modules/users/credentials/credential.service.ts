import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import type Database from "better-sqlite3";

export class CredentialService {
  private readonly key: Buffer;

  constructor(
    private readonly db: Database.Database,
    encodedKey = process.env.SIMULATION_CREDENTIAL_KEY,
  ) {
    if (!encodedKey) {
      throw new Error("SIMULATION_CREDENTIAL_KEY is required");
    }

    this.key = Buffer.from(encodedKey, "base64");
    if (this.key.length !== 32) {
      throw new Error("SIMULATION_CREDENTIAL_KEY must encode exactly 32 bytes");
    }
  }

  store(simulationUserId: string, password: string): void {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", this.key, iv);
    const encrypted = Buffer.concat([
      cipher.update(password, "utf8"),
      cipher.final(),
    ]);
    const value = [
      iv.toString("base64"),
      cipher.getAuthTag().toString("base64"),
      encrypted.toString("base64"),
    ].join(":");

    this.db.prepare(`
      INSERT INTO user_credentials (simulation_user_id, encrypted_password)
      VALUES (?, ?)
      ON CONFLICT(simulation_user_id) DO UPDATE
      SET encrypted_password = excluded.encrypted_password
    `).run(simulationUserId, value);
  }

  retrieve(simulationUserId: string): string {
    const row = this.db.prepare(`
      SELECT encrypted_password AS value
      FROM user_credentials
      WHERE simulation_user_id = ?
    `).get(simulationUserId) as { value: string } | undefined;

    if (!row) throw new Error("Credentials not found");

    const [ivEncoded, tagEncoded, encryptedEncoded] = row.value.split(":");
    if (!ivEncoded || !tagEncoded || !encryptedEncoded) {
      throw new Error("Invalid encrypted credential");
    }

    const decipher = createDecipheriv(
      "aes-256-gcm",
      this.key,
      Buffer.from(ivEncoded, "base64"),
    );
    decipher.setAuthTag(Buffer.from(tagEncoded, "base64"));

    return Buffer.concat([
      decipher.update(Buffer.from(encryptedEncoded, "base64")),
      decipher.final(),
    ]).toString("utf8");
  }
}
