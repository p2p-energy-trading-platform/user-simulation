
import { config } from "./config/index.js";
import { logger } from "./logger/index.js";
import { ApplicationStatus } from "./types/index.js";

export class Application {

    private status: ApplicationStatus = ApplicationStatus.Stopped;

    public getStatus(): ApplicationStatus {
        return this.status;
    }

    public async start(): Promise<void> {

        if (this.status !== ApplicationStatus.Stopped) {

            logger.warn("Application cannot start", {
                currentStatus: this.status,
            });

            return;

        }

        try {

            this.status = ApplicationStatus.Starting;

            logger.info("Starting application", {
                name: config.name,
                environment: config.environment,
                port: config.port,
            });

            this.status = ApplicationStatus.Running;

            logger.info("Application started successfully");

        } catch (error) {

            this.status = ApplicationStatus.Failed;

            logger.error("Application startup failed", {
                error: error instanceof Error ? error.message : String(error),
            });

            throw error;

        }

    }

    public async stop(): Promise<void> {

        if (this.status !== ApplicationStatus.Running) {
            
            logger.warn("Application cannot stop", {
                currentStatus: this.status,
            });

            return;

        }

        this.status = ApplicationStatus.Stopping;

        logger.info("Stopping application");

        this.status = ApplicationStatus.Stopped;

        logger.info("Application stopped successfully");

    }
    
}
