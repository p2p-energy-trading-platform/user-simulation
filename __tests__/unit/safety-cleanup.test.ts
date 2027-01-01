import { describe, expect, it } from "vitest";
import { UserDatabase } from "../../src/infrastructure/database/database.js";
import { UserRepository } from "../../src/modules/users/user.repository.js";
import { UserCleanupService } from "../../src/modules/users/cleanup/user-cleanup.service.js";
import type { GridXClient } from "../../src/integrations/gridx/gridx.types.js";
import type { CreateSimulatedUserInput } from "../../src/modules/users/user.types.js";

describe("UserCleanupService", () => {
  it("cleans an inactive account and records success", async () => {
    const database = new UserDatabase(":memory:");
    const repository = new UserRepository(database.connection);
    const now = new Date().toISOString();
    repository.create({
      simulationUserId: "sim-1",
      gridxUserId: "gridx-1",
      name: "Sim 1",
      email: "sim-1@example.invalid",
      gridxRole: "CONSUMER",
      accountStatus: "ACTIVE",
      managementStatus: "INACTIVE",
      createdAt: now,
      lastUsedAt: now,
    });

    const gridx: GridXClient = {
      register: async (_input: CreateSimulatedUserInput) => ({
        userId: "gridx-1",
        accountStatus: "ACTIVE",
        requiresVerification: false,
      }),
      verify: async (_email: string, _otp: string) => ({
        verified: true,
        accountStatus: "ACTIVE",
      }),
      getUser: async (userId: string) => ({
        userId,
        accountStatus: "ACTIVE",
        role: "CONSUMER",
      }),
      cleanupAccount: async (_userId: string) => true,
    };

    const cleanup = new UserCleanupService(
      repository,
      gridx,
      database.connection,
    );

    await cleanup.cleanup("sim-1", "Test cleanup");

    expect(repository.findBySimulationUserId("sim-1")?.managementStatus).toBe(
      "CLEANED",
    );
    const history = database.connection.prepare(
      "SELECT result FROM cleanup_history WHERE simulation_user_id = ?",
    ).get("sim-1") as { result: string };
    expect(history.result).toBe("SUCCESS");
    database.close();
  });

  it("records external cleanup failure without marking cleaned", async () => {
    const database = new UserDatabase(":memory:");
    const repository = new UserRepository(database.connection);
    const now = new Date().toISOString();
    repository.create({
      simulationUserId: "sim-2",
      gridxUserId: "gridx-2",
      name: "Sim 2",
      email: "sim-2@example.invalid",
      gridxRole: "CONSUMER",
      accountStatus: "ACTIVE",
      managementStatus: "INACTIVE",
      createdAt: now,
      lastUsedAt: now,
    });

    const gridx: GridXClient = {
      register: async (_input: CreateSimulatedUserInput) => ({
        userId: "gridx-2",
        accountStatus: "ACTIVE",
        requiresVerification: false,
      }),
      verify: async (_email: string, _otp: string) => ({
        verified: true,
        accountStatus: "ACTIVE",
      }),
      getUser: async (userId: string) => ({
        userId,
        accountStatus: "ACTIVE",
        role: "CONSUMER",
      }),
      cleanupAccount: async (_userId: string) => false,
    };

    const cleanup = new UserCleanupService(
      repository,
      gridx,
      database.connection,
    );

    await expect(cleanup.cleanup("sim-2", "Test cleanup")).rejects.toThrow(
      "GridX cleanup reported failure",
    );
    expect(repository.findBySimulationUserId("sim-2")?.managementStatus).toBe(
      "CLEANUP_PENDING",
    );
    database.close();
  });
});
