import type { AppConfig } from "../../../types/index.js";

export class UserIsolationSafetyService {
  constructor(private readonly config: AppConfig) {}

  validateEnvironment(): void {
    if (this.config.environment === "production") {
      throw new Error("Production environment simulation is prohibited");
    }

    if (!this.config.approvedAuthUrls.includes(this.config.gridxAuthUrl)) {
      throw new Error(
        `GridX Auth URL is not an approved simulation endpoint: ${this.config.gridxAuthUrl}`,
      );
    }
  }

  validateUser(
    owned: boolean,
    environment: string,
  ): void {
    if (!owned) throw new Error("Account is not managed by the simulator");
    if (environment !== this.config.environment) {
      throw new Error(
        `Account environment ${environment} does not match ${this.config.environment}`,
      );
    }
  }
}
