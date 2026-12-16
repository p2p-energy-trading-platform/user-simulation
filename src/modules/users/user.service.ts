
import type { GridXRole } from "./user.types.js";
import { UserCreationService } from "./creation/user-creation.service.js";
import { UserRetrievalService } from "./retrieval/user-retrieval.service.js";
import { UserReuseService } from "./reuse/user-reuse.service.js";

export class UserService {
  constructor(
    private readonly creation: UserCreationService,
    private readonly retrieval: UserRetrievalService,
    private readonly reuse: UserReuseService,
  ) {}

  async obtainUsers(
    role: GridXRole,
    count: number,
  ) {
    if (!Number.isInteger(count) || count < 1) {
      throw new Error("User count must be positive");
    }

    const existing = this.reuse.findReusableUsers(role, count);

    const users = [...existing];

    while (users.length < count) {
      const user = await this.creation.create(role);

      if (user.managementStatus !== "ACTIVE") {
        throw new Error(
          `Registration verification required for ${user.email}`,
        );
      }

      users.push(user);
    }

    return users;
  }

  getUser(id: string) {
    return this.retrieval.getBySimulationId(id);
  }
}
