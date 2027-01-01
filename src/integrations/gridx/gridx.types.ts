
import type { CreateSimulatedUserInput } from "../../modules/users/user.types.js";

export interface GridXRegistrationResult {
  userId: string;
  accountStatus: string;
  requiresVerification: boolean;
}

export interface GridXVerificationResult {
  verified: boolean;
  accountStatus: string;
}

export interface GridXClient {
  register(
    input: CreateSimulatedUserInput,
  ): Promise<GridXRegistrationResult>;

  verify(
    email: string,
    otp: string,
  ): Promise<GridXVerificationResult>;

  getUser(
    userId: string,
  ): Promise<{
    userId: string;
    accountStatus: string;
    role: string;
  }>;

  cleanupAccount(userId: string): Promise<boolean>;
}
