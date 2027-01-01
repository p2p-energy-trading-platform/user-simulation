import { UserRepository } from "../user.repository.js";
import type { SimulatedUser } from "../user.types.js";

export class UserLifecycleService {
  constructor(private readonly repository: UserRepository) {}

  activate(id: string): SimulatedUser {
    this.repository.updateStatus(id, "ACTIVE", "Account registration and verification completed");
    const user = this.repository.findBySimulationUserId(id);
    if (!user) throw new Error("Simulated user not found");
    return user;
  }

  deactivate(id: string): SimulatedUser {
    this.repository.updateStatus(id, "INACTIVE", "Account deactivated for simulation");
    const user = this.repository.findBySimulationUserId(id);
    if (!user) throw new Error("Simulated user not found");
    return user;
  }

  reactivate(id: string): SimulatedUser {
    this.repository.updateStatus(id, "ACTIVE", "Account returned to simulation eligibility");
    const user = this.repository.findBySimulationUserId(id);
    if (!user) throw new Error("Simulated user not found");
    return user;
  }

  fail(id: string, reason: string): SimulatedUser {
    this.repository.updateStatus(id, "FAILED", reason);
    const user = this.repository.findBySimulationUserId(id);
    if (!user) throw new Error("Simulated user not found");
    return user;
  }
}
