import type { GridXRole } from "../user.types.js";
import { UserReuseService } from "../reuse/user-reuse.service.js";

export class MultiUserService {
  constructor(private readonly reuse: UserReuseService) {}

  async assignConcurrent(
    assignments: Array<{
      role: GridXRole;
      count: number;
      executionId: string;
    }>,
  ) {
    const assigned = await Promise.all(
      assignments.map(async ({ role, count, executionId }) =>
        this.reuse.assignUsers(role, count, executionId),
      ),
    );
    return assigned.flat();
  }

  release(simulationUserIds: string[]): void {
    this.reuse.releaseUsers(simulationUserIds);
  }
}
