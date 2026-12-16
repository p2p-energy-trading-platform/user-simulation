
import { randomUUID, randomBytes } from "node:crypto";
import type { CreateSimulatedUserInput } from "./user.types.js";

export function createUserIdentity() {
  const id = randomUUID();

  return {
    simulationUserId: id,
    email: `sim-${id}@${process.env.SIMULATION_EMAIL_DOMAIN ?? "example.invalid"}`,
    name: `Simulated User ${id.slice(0, 8)}`,
  };
}

export function generatePassword(): string {
  return randomBytes(24).toString("base64url") + "Aa1!";
}

export function createUserInput(
  gridxRole: CreateSimulatedUserInput["gridxRole"],
): CreateSimulatedUserInput {
  const identity = createUserIdentity();

  return {
    ...identity,
    gridxRole,
    password: generatePassword(),
  };
}
