
import type Database from "better-sqlite3";
import type {
  SimulatedUser,
  UserManagementStatus,
} from "./user.types.js";
import { validateTransition } from "./user.status.js";

export class UserRepository {
  constructor(private readonly db: Database.Database) {}

  create(user: SimulatedUser): void {
    this.db.prepare(`
      INSERT INTO simulated_users (
        simulation_user_id,
        gridx_user_id,
        name,
        email,
        gridx_role,
        account_status,
        management_status,
        created_at,
        last_used_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      user.simulationUserId,
      user.gridxUserId,
      user.name,
      user.email,
      user.gridxRole,
      user.accountStatus,
      user.managementStatus,
      user.createdAt,
      user.lastUsedAt,
    );
  }

  findBySimulationUserId(
    id: string,
  ): SimulatedUser | undefined {
    return this.db.prepare(`
      SELECT
        simulation_user_id AS simulationUserId,
        gridx_user_id AS gridxUserId,
        name,
        email,
        gridx_role AS gridxRole,
        account_status AS accountStatus,
        management_status AS managementStatus,
        created_at AS createdAt,
        last_used_at AS lastUsedAt
      FROM simulated_users
      WHERE simulation_user_id = ?
    `).get(id) as SimulatedUser | undefined;
  }

  findByGridxUserId(
    id: string,
  ): SimulatedUser | undefined {
    return this.db.prepare(`
      SELECT
        simulation_user_id AS simulationUserId,
        gridx_user_id AS gridxUserId,
        name,
        email,
        gridx_role AS gridxRole,
        account_status AS accountStatus,
        management_status AS managementStatus,
        created_at AS createdAt,
        last_used_at AS lastUsedAt
      FROM simulated_users
      WHERE gridx_user_id = ?
    `).get(id) as SimulatedUser | undefined;
  }

  findAvailableUsers(
    role?: string,
  ): SimulatedUser[] {
    const query = `
      SELECT
        simulation_user_id AS simulationUserId,
        gridx_user_id AS gridxUserId,
        name,
        email,
        gridx_role AS gridxRole,
        account_status AS accountStatus,
        management_status AS managementStatus,
        created_at AS createdAt,
        last_used_at AS lastUsedAt
      FROM simulated_users
      WHERE management_status = 'ACTIVE'
      ${role ? "AND gridx_role = ?" : ""}
    `;

    return (
      role
        ? this.db.prepare(query).all(role)
        : this.db.prepare(query).all()
    ) as SimulatedUser[];
  }

  updateStatus(
    id: string,
    next: UserManagementStatus,
    reason: string,
  ): void {
    const update = this.db.transaction(() => {
      const user = this.findBySimulationUserId(id);

      if (!user) {
        throw new Error("Simulated user not found");
      }

      validateTransition(user.managementStatus, next);

      this.db.prepare(`
        UPDATE simulated_users
        SET management_status = ?
        WHERE simulation_user_id = ?
      `).run(next, id);

      this.db.prepare(`
        INSERT INTO user_status_history (
          simulation_user_id,
          previous_status,
          new_status,
          reason,
          created_at
        ) VALUES (?, ?, ?, ?, ?)
      `).run(
        id,
        user.managementStatus,
        next,
        reason,
        new Date().toISOString(),
      );
    });

    update();
  }

  closeAssignment(id: string): void {
    this.db.prepare(`
      DELETE FROM user_assignments_v2
      WHERE simulation_user_id = ?
    `).run(id);
  }

  assign(
    id: string,
    executionId: string,
    scenarioRole?: string,
  ): void {
    const assign = this.db.transaction(() => {
      const user = this.findBySimulationUserId(id);
      if (!user) throw new Error("Simulated user not found");
      if (user.managementStatus !== "ACTIVE") {
        throw new Error(`User ${id} is not available`);
      }

      const existing = this.db.prepare(`
        SELECT simulation_user_id
        FROM user_assignments_v2
        WHERE simulation_user_id = ?
      `).get(id);
      if (existing) throw new Error(`User ${id} is already assigned`);

      this.updateStatus(id, "IN_USE", `Assigned to execution ${executionId}`);
      this.db.prepare(`
        INSERT INTO user_assignments_v2 (
          simulation_user_id, execution_id, scenario_role, assigned_at
        ) VALUES (?, ?, ?, ?)
      `).run(id, executionId, scenarioRole ?? null, new Date().toISOString());
    });

    assign();
  }

  release(id: string): void {
    const release = this.db.transaction(() => {
      const user = this.findBySimulationUserId(id);
      if (!user) throw new Error("Simulated user not found");
      if (user.managementStatus !== "IN_USE") {
        throw new Error(`User ${id} is not in use`);
      }

      this.db.prepare(`
        DELETE FROM user_assignments_v2
        WHERE simulation_user_id = ?
      `).run(id);
      this.updateStatus(id, "ACTIVE", "Released from execution");
    });

    release();
  }

  updateGridXId(
    id: string,
    gridxUserId: string,
    accountStatus: string,
  ): void {
    this.db.prepare(`
      UPDATE simulated_users
      SET gridx_user_id = ?, account_status = ?
      WHERE simulation_user_id = ?
    `).run(gridxUserId, accountStatus, id);
  }
}
