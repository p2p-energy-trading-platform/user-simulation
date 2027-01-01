import { config } from "./config/index.js";
import { logger } from "./logger/index.js";
import { UserDatabase } from "./infrastructure/database/database.js";
import { GridXGrpcClient } from "./integrations/gridx/gridx.client.js";
import { UserRepository } from "./modules/users/user.repository.js";
import { UserIsolationSafetyService } from "./modules/users/isolation/safety.service.js";
import { ApplicationStatus, type AppConfig } from "./types/index.js";

export class Application {
    private status: ApplicationStatus = ApplicationStatus.Stopped;
    private database?: UserDatabase;
    private repository?: UserRepository;

    constructor(private readonly appConfig: AppConfig = config) {}

    public getStatus(): ApplicationStatus {
        return this.status;
    }

    public getDatabase(): UserDatabase | undefined {
        return this.database;
    }

    public getRepository(): UserRepository | undefined {
        return this.repository;
    }

    public async start(): Promise<void> {
        if (this.status !== ApplicationStatus.Stopped) {
            logger.warn("Application cannot start", { currentStatus: this.status });
            return;
        }

        try {
            this.status = ApplicationStatus.Starting;
            const safety = new UserIsolationSafetyService(this.appConfig);
            safety.validateEnvironment();

            logger.info("Starting application", {
                name: this.appConfig.name,
                environment: this.appConfig.environment,
            });

            this.database = new UserDatabase(this.appConfig.databasePath);
            this.repository = new UserRepository(this.database.connection);
            new GridXGrpcClient(this.appConfig.gridxAuthUrl);
            this.status = ApplicationStatus.Running;
            logger.info("Application started successfully");
        } catch (error) {
            this.status = ApplicationStatus.Failed;
            this.database?.close();
            this.database = undefined;
            logger.error("Application startup failed", {
                error: error instanceof Error ? error.message : String(error),
            });
            throw error;
        }
    }

    public async stop(): Promise<void> {
        if (this.status !== ApplicationStatus.Running) {
            logger.warn("Application cannot stop", { currentStatus: this.status });
            return;
        }

        this.status = ApplicationStatus.Stopping;
        logger.info("Stopping application");
        this.database?.close();
        this.database = undefined;
        this.repository = undefined;
        this.status = ApplicationStatus.Stopped;
        logger.info("Application stopped successfully");
    }
}
