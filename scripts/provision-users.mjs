import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { createClient } from "@connectrpc/connect";
import { createGrpcTransport } from "@connectrpc/connect-node";
import { AuthService } from "@p2p-energy-trading-platform/typescript-sdk/gen/gridx/auth/v1/auth_pb";

function argument(name, fallback) {
  const index = process.argv.indexOf(`--${name}`);
  if (index >= 0 && process.argv[index + 1]) return process.argv[index + 1];
  return fallback;
}

function encrypt(plaintext, key) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return `${iv.toString("base64")}:${cipher.getAuthTag().toString("base64")}:${encrypted.toString("base64")}`;
}

function masterKey() {
  const encoded = process.env.SIMULATION_CREDENTIAL_KEY;
  if (!encoded) throw new Error("SIMULATION_CREDENTIAL_KEY is required (base64-encoded 32-byte key)");
  const key = Buffer.from(encoded, "base64");
  if (key.length !== 32) throw new Error("SIMULATION_CREDENTIAL_KEY must encode exactly 32 bytes");
  return key;
}

const count = Number(argument("count", process.env.SIMULATION_USER_COUNT ?? "1"));
const role = argument("role", "CONSUMER");
const databasePath = argument("database", process.env.SIMULATION_DATABASE ?? "data/simulation.sqlite");
const authUrl = argument("auth-url", process.env.GRIDX_AUTH_GRPC_URL ?? "http://127.0.0.1:50051");
const emailDomain = process.env.SIMULATION_EMAIL_DOMAIN ?? "simulation.invalid";

if (!Number.isInteger(count) || count < 1) throw new Error("--count must be a positive integer");
if (role !== "CONSUMER" && role !== "PROSUMER") throw new Error("--role must be CONSUMER or PROSUMER");

fs.mkdirSync(path.dirname(databasePath), { recursive: true });
const db = new Database(databasePath);
db.pragma("foreign_keys = ON");
db.exec(fs.readFileSync(new URL("../src/infrastructure/database/migrations/001_create_simulated_users.sql", import.meta.url), "utf8"));
db.exec(fs.readFileSync(new URL("../src/infrastructure/database/migrations/002_secure_credentials_and_assignments.sql", import.meta.url), "utf8"));
try {
  db.exec(fs.readFileSync(new URL("../src/infrastructure/database/migrations/003_isolation_and_cleanup.sql", import.meta.url), "utf8"));
} catch (error) {
  if (!String(error).includes("duplicate column name")) throw error;
}

const transport = createGrpcTransport({ baseUrl: authUrl });
const auth = createClient(AuthService, transport);
const key = masterKey();

const insertUser = db.prepare(`
  INSERT INTO simulated_users (
    simulation_user_id, gridx_user_id, name, email, gridx_role, account_status,
    management_status, created_at, last_used_at
  ) VALUES (?, NULL, ?, ?, ?, 'UNKNOWN', 'CREATED', ?, NULL)
  ON CONFLICT(email) DO NOTHING
`);
const updateGridX = db.prepare(`
  UPDATE simulated_users
  SET gridx_user_id = ?, account_status = ?, management_status = 'PENDING'
  WHERE simulation_user_id = ?
`);
const insertCredential = db.prepare(`
  INSERT INTO user_credentials (simulation_user_id, encrypted_password)
  VALUES (?, ?)
  ON CONFLICT(simulation_user_id) DO UPDATE SET encrypted_password = excluded.encrypted_password
`);

async function provision() {
  const simulationUserId = crypto.randomUUID();
  const name = `GridX Simulated User ${simulationUserId.slice(0, 8)}`;
  const email = `sim-${simulationUserId}@${emailDomain}`;
  const password = crypto.randomBytes(24).toString("base64url") + "Aa1!";

  const insertResult = insertUser.run(simulationUserId, name, email, role, new Date().toISOString());
  if (insertResult.changes !== 1) throw new Error(`User identity conflict for ${email}`);
  try {
    const registered = await auth.register({ name, email, password });
    updateGridX.run(registered.userId, registered.status, simulationUserId);
    insertCredential.run(simulationUserId, encrypt(password, key));
    db.prepare(`
      INSERT INTO user_status_history (simulation_user_id, previous_status, new_status, reason, created_at)
      VALUES (?, 'CREATED', 'PENDING', 'Provisioned through Auth service', ?)
    `).run(simulationUserId, new Date().toISOString());
    return { simulationUserId, gridxUserId: registered.userId, email };
  } catch (error) {
    db.prepare("UPDATE simulated_users SET management_status = 'FAILED' WHERE simulation_user_id = ?")
      .run(simulationUserId);
    db.prepare(`
      INSERT INTO user_status_history (simulation_user_id, previous_status, new_status, reason, created_at)
      VALUES (?, 'CREATED', 'FAILED', ?, ?)
    `).run(simulationUserId, error instanceof Error ? error.message : String(error), new Date().toISOString());
    throw error;
  }
}

const results = [];
for (let index = 0; index < count; index++) results.push(await provision());
console.log(JSON.stringify(results, null, 2));
db.close();
