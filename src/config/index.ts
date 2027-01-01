import { z } from "zod";
import { type AppConfig, LogLevel } from "../types/index.js";

const configSchema = z.object({

    name: z.string().default("Gridx User Simulation"),
    environment: z
        .enum(["development", "test", "production"])
        .default("development"),
    port: z.coerce.number().int().min(1).max(65535).default(3000),
    logLevel: z.nativeEnum(LogLevel).default(LogLevel.Info),
    databasePath: z.string().default("data/simulation.sqlite"),
    gridxAuthUrl: z.string().url().default("http://127.0.0.1:50051"),
    approvedAuthUrls: z.string().default("http://127.0.0.1:50051,http://localhost:50051"),
    allowProduction: z.string().default("false"),
        
});


function loadConfig(): AppConfig {

    const result = configSchema.safeParse({

        name: process.env.APP_NAME,
        environment: process.env.NODE_ENV,
        port: process.env.PORT,
        logLevel: process.env.LOG_LEVEL,
        databasePath: process.env.SIMULATION_DATABASE,
        gridxAuthUrl: process.env.GRIDX_AUTH_GRPC_URL,
        approvedAuthUrls: process.env.GRIDX_APPROVED_AUTH_URLS,
        allowProduction: process.env.SIMULATION_ALLOW_PRODUCTION,
        
    });

    if (!result.success) {

        throw new Error(
            `Invalid application configuration: ${z.prettifyError(result.error)}`,
        );

    }

    const parsed = result.data;
    return Object.freeze({
        ...parsed,
        allowProduction: parsed.allowProduction.toLowerCase() === "true",
        approvedAuthUrls: parsed.approvedAuthUrls
            .split(",")
            .map((url) => url.trim())
            .filter(Boolean),
    });

}

export const config: AppConfig = loadConfig();