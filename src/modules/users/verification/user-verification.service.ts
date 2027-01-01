
import type { GridXClient } from "../../../integrations/gridx/gridx.types.js";
import { UserRepository } from "../user.repository.js";

export class UserVerificationService {
  constructor(
    private readonly repository: UserRepository,
    private readonly gridx: GridXClient,
  ) {}

  async verify(simulationUserId: string, otp: string): Promise<boolean> {
    const user = this.repository.findBySimulationUserId(
      simulationUserId,
    );

    if (!user?.gridxUserId) {
      throw new Error("GridX account is not registered");
    }

    if (user.managementStatus !== "PENDING") {
      throw new Error("User is not awaiting verification");
    }

    const result = await this.gridx.verify(user.email, otp);

    if (!result.verified) {
      return false;
    }

    const account = await this.gridx.getUser(user.gridxUserId);

    if (
      account.accountStatus !== "ACTIVE" ||
      account.userId !== user.gridxUserId
    ) {
      return false;
    }

    this.repository.updateStatus(
      simulationUserId,
      "ACTIVE",
      "GridX account verification successful",
    );

    return true;
  }
}
