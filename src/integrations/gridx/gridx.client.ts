import { createClient } from "@connectrpc/connect";
import { createGrpcTransport } from "@connectrpc/connect-node";
import { AuthService } from "@p2p-energy-trading-platform/typescript-sdk/gen/gridx/auth/v1/auth_pb";
import type {
  GridXClient,
  GridXRegistrationResult,
  GridXVerificationResult,
} from "./gridx.types.js";
import type { CreateSimulatedUserInput } from "../../modules/users/user.types.js";

export class GridXGrpcClient implements GridXClient {
  private readonly auth;

  constructor(baseUrl: string) {
    const transport = createGrpcTransport({
      baseUrl,
    });
    this.auth = createClient(AuthService, transport);
  }

  async register(
    input: CreateSimulatedUserInput,
  ): Promise<GridXRegistrationResult> {
    const result = await this.auth.register({
      name: input.name,
      email: input.email,
      password: input.password,
    });

    return {
      userId: result.userId,
      accountStatus: result.status,
      requiresVerification: true,
    };
  }

  async verify(
    email: string,
    otp: string,
  ): Promise<GridXVerificationResult> {
    const result = await this.auth.verifyEmail({ email, otp });
    return {
      verified: result.success,
      accountStatus: result.success ? "ACTIVE" : "PENDING",
    };
  }

  async getUser(userId: string) {
    const result = await this.auth.getUser({ userId });
    return {
      userId: result.userId,
      accountStatus: result.status,
      role: result.role,
    };
  }

  async cleanupAccount(userId: string): Promise<boolean> {
    const result = await this.auth.logoutAll(
      {},
      { headers: { "x-gridx-user-id": userId } },
    );
    return result.success;
  }
}
