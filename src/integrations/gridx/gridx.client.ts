
import type {
  GridXClient,
  GridXRegistrationResult,
  GridXVerificationResult,
} from "./gridx.types.js";

import type { CreateSimulatedUserInput } from "../../modules/users/user.types.js";

export class GridXHttpClient implements GridXClient {
  constructor(
    private readonly baseUrl: string,
    private readonly apiKey?: string,
  ) {}

  private async request<T>(
    path: string,
    options: RequestInit = {},
  ): Promise<T> {
    const response = await fetch(
      `${this.baseUrl}${path}`,
      {
        ...options,
        headers: {
          "Content-Type": "application/json",
          ...(this.apiKey
            ? { "X-API-Key": this.apiKey }
            : {}),
          ...options.headers,
        },
        signal: AbortSignal.timeout(10_000),
      },
    );

    if (!response.ok) {
      throw new Error(
        `GridX API error: ${response.status}`,
      );
    }

    return response.json() as Promise<T>;
  }

  async register(
    input: CreateSimulatedUserInput,
  ): Promise<GridXRegistrationResult> {
    // Replace with the actual account-registration route.
    return this.request("/REPLACE_WITH_REGISTRATION_ROUTE", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async verify(
    userId: string,
  ): Promise<GridXVerificationResult> {
    // Replace with the actual verification mechanism.
    return this.request(
      `/REPLACE_WITH_VERIFICATION_ROUTE/${encodeURIComponent(userId)}`,
    );
  }

  async getUser(userId: string) {
    // Replace with the actual account retrieval route.
    return this.request<{
      userId: string;
      accountStatus: string;
      role: string;
    }>(
      `/REPLACE_WITH_USER_ROUTE/${encodeURIComponent(userId)}`,
    );
  }
}
