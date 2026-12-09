import { config } from "../config/index.js";
import { LogLevel } from "../types/index.js";

const LOG_LEVEL_PRIORITY: Record<LogLevel, number> = {
    [LogLevel.Debug]: 0,
    [LogLevel.Info]: 1,
    [LogLevel.Warn]: 3,
    [LogLevel.Error]: 3,
};


function shouldLog(level: LogLevel): boolean {

    return LOG_LEVEL_PRIORITY[level] >= LOG_LEVEL_PRIORITY[config.logLevel];

}

function log(level: LogLevel, message: string, context?: Record<string, unknown>): void {
    
    if (!shouldLog(level)) {
        return;
    }

    const entry = {
        timestamp: new Date().toISOString(),
        level,
        message,
        ...(context && { context }),
    };

    const output = JSON.stringify(entry);

    if (level === LogLevel.Error) {
        console.error(output);
    } else if (level === LogLevel.Warn) {
        console.warn(output);
    } else {
        console.log(output);
    }

}

export const logger = {

    debug: (message: string, context?: Record<string, unknown>) =>
        log(LogLevel.Debug, message, context),

    info: (message: string, context?: Record<string, unknown>) =>
        log(LogLevel.Info, message, context),

    warn: (message: string, context?: Record<string, unknown>) =>
        log(LogLevel.Warn, message, context),

    error: (message: string, context?: Record<string, unknown>) =>
        log(LogLevel.Error, message, context),

};