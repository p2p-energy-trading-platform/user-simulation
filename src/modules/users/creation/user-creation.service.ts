
import { randomUUID } from "node:crypto";
import type { GridXClient } from "../../../../src/integrations/gridx/gridx.types.js";
import { UserRepository } from "../user.repository.js";
import type { GridXRole, SimulatedUser } from "../user.types.js";
import { createUserInput } from "../user.factory.js";

export class UserCreationService {
  constructor(
    private readonly repository: UserRepository,
    private readonly gridx: GridXClient,
  ) {}

  async create(role: GridXRole): Promise<SimulatedUser> {
    const input = createUserInput(role);
    const now = new Date().toISOString();

    const user: SimulatedUser = {
      simulationUserId: randomUUID(),
      gridxUserId: null,
      name: input.name,
      email: input.email,
      gridxRole: role,
      accountStatus: "UNKNOWN",
      managementStatus: "CREATED",
      createdAt: now,
      lastUsedAt: null,
    };

    this.repository.create(user);
    this.repository.updateStatus(
      user.simulationUserId,
      "PENDING",
      "Registration started",
    );

    try {
      const result = await this.gridx.register(input);

      const registeredUser = {
        ...user,
        gridxUserId: result.userId,
        accountStatus: result.accountStatus,
      };

      this.repository.updateGridXId(
        user.simulationUserId,
        result.userId,
        result.accountStatus,
      );

      if (result.requiresVerification) {
        return {
          ...registeredUser,
          managementStatus: "PENDING",
        };
      }

      return registeredUser;
    } catch (error) {
      this.repository.updateStatus(
        user.simulationUserId,
        "FAILED",
        error instanceof Error ? error.message : "Registration failed",
      );

      throw error;
    }
  }
}
