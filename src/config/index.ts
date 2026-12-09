import { z } from "zod";
import { type AppConfig, LogLevel } from "../types/index.js";

const configSchema = z.object({

    name: z.string().default("Gridx User Simulation"),
    environment: z
        .enum(["development", "test", "production"])
        .default("development"),
    port: z.coerce.number().int().min(1).max(65535).default(3000),
    logLevel: z.nativeEnum(LogLevel).default(LogLevel.Info),
        
});


function loadConfig(): AppConfig {

    const result = configSchema.safeParse({

        name: process.env.APP_NAME,
        environment: process.env.NODE_ENV,
        port: process.env.PORT,
        logLevel: process.env.LOG_LEVEL,
        
    });

    if (!result.success) {

        throw new Error(
            `Invalid application configuration: ${z.prettifyError(result.error)}`,
        );

    }

    return Object.freeze(result.data);

}

export const config: AppConfig = loadConfig();