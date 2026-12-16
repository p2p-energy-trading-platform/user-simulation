
import { UserRepository } from "../user.repository.js";
import type { GridXRole } from "../user.types.js";

export class UserReuseService {
  constructor(
    private readonly repository: UserRepository,
  ) {}

  findReusableUsers(
    role: GridXRole,
    count: number,
  ) {
    if (!Number.isInteger(count) || count < 1) {
      throw new Error("Invalid user count");
    }

    return this.repository
      .findAvailableUsers(role)
      .slice(0, count);
  }

  hasEnoughUsers(
    role: GridXRole,
    count: number,
  ): boolean {
    return this.findReusableUsers(role, count).length >= count;
  }
}
