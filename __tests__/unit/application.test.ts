import { describe, expect, it } from "vitest";
import { Application } from "../../src/app.js";
import { ApplicationStatus, LogLevel } from "../../src/types/index.js";

const config = {
  name: "Test Simulation",
  environment: "test" as const,
  port: 3000,
  logLevel: LogLevel.Error,
  databasePath: ":memory:",
  gridxAuthUrl: "http://127.0.0.1:50051",
  approvedAuthUrls: ["http://127.0.0.1:50051"],
  allowProduction: false,
};

describe("Application", () => {
  it("starts, initializes the database, and stops", async () => {
    const application = new Application(config);

    await application.start();

    expect(application.getStatus()).toBe(ApplicationStatus.Running);
    expect(application.getDatabase()?.connection).toBeDefined();
    expect(application.getRepository()).toBeDefined();

    await application.stop();
    expect(application.getStatus()).toBe(ApplicationStatus.Stopped);
  });

  it("rejects a non-approved Auth endpoint", async () => {
    const application = new Application({
      ...config,
      gridxAuthUrl: "http://example.invalid:50051",
    });

    await expect(application.start()).rejects.toThrow(
      "not an approved simulation endpoint",
    );
  });

  it("rejects production", async () => {
    const application = new Application({
      ...config,
      environment: "production",
    });

    await expect(application.start()).rejects.toThrow(
      "Production environment simulation is prohibited",
    );
  });
});
