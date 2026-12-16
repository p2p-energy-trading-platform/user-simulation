
import { UserRepository } from "../user.repository.js";

export class UserRetrievalService {
  constructor(
    private readonly repository: UserRepository,
  ) {}

  getBySimulationId(id: string) {
    const user = this.repository.findBySimulationUserId(id);

    if (!user) {
      throw new Error("Simulated user not found");
    }

    return user;
  }

  getByGridXId(id: string) {
    const user = this.repository.findByGridxUserId(id);

    if (!user) {
      throw new Error("GridX user not managed by simulator");
    }

    return user;
  }

  getAvailableUsers(role?: string) {
    return this.repository.findAvailableUsers(role);
  }
}
