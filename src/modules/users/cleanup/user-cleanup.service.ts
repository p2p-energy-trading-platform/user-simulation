import type Database from "better-sqlite3";
import type { GridXClient } from "../../../integrations/gridx/gridx.types.js";
import { UserRepository } from "../user.repository.js";
import type { UserManagementStatus } from "../user.types.js";

export interface CleanupCandidate {
  simulationUserId: string;
  gridxUserId: string | null;
  managementStatus: UserManagementStatus;
  lastUsedAt: string | null;
}

export class UserCleanupService {
  constructor(
    private readonly repository: UserRepository,
    private readonly gridx: GridXClient,
    private readonly db: Database.Database,
  ) {}

  findCandidates(expiredBefore: string): CleanupCandidate[] {
    return this.db.prepare(`
      SELECT
        simulation_user_id AS simulationUserId,
        gridx_user_id AS gridxUserId,
        management_status AS managementStatus,
        last_used_at AS lastUsedAt
      FROM simulated_users
      WHERE management_status IN ('FAILED', 'INACTIVE')
         OR (management_status = 'ACTIVE' AND (last_used_at IS NULL OR last_used_at < ?))
    `).all(expiredBefore) as CleanupCandidate[];
  }

  async cleanup(
    simulationUserId: string,
    reason: string,
  ): Promise<void> {
    const user = this.repository.findBySimulationUserId(simulationUserId);
    if (!user) throw new Error("Simulated user not found");

    if (user.managementStatus === "IN_USE") {
      throw new Error("Cannot clean up an account assigned to an active execution");
    }

    this.repository.updateStatus(
      simulationUserId,
      "CLEANUP_PENDING",
      reason,
    );

    try {
      if (user.gridxUserId) {
        const cleaned = await this.gridx.cleanupAccount(user.gridxUserId);
        if (!cleaned) throw new Error("GridX cleanup reported failure");
      }
      this.repository.updateStatus(
        simulationUserId,
        "CLEANED",
        "Cleanup completed",
      );
      this.db.prepare(`
        INSERT INTO cleanup_history (
          simulation_user_id, result, reason, created_at
        ) VALUES (?, 'SUCCESS', ?, ?)
      `).run(simulationUserId, reason, new Date().toISOString());
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.db.prepare(`
        INSERT INTO cleanup_history (
          simulation_user_id, result, reason, created_at
        ) VALUES (?, 'FAILED', ?, ?)
      `).run(simulationUserId, message, new Date().toISOString());
      throw error;
    }
  }
}
