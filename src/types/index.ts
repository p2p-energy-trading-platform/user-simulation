export enum ApplicationStatus {
    Starting = "starting",
    Running = "running",
    Stopping = "stopping",
    Stopped = "stopped",
    Failed = "failed"
}


export type Environment = "development" | "test" | "production";


export interface AppConfig {
    readonly name: string;
    readonly environment: Environment;
    readonly port: number;
    readonly logLevel: LogLevel;
    readonly databasePath: string;
    readonly gridxAuthUrl: string;
    readonly approvedAuthUrls: readonly string[];
    readonly allowProduction: boolean;
}


export enum LogLevel {
    Debug = "debug",
    Info = "info",
    Warn = "warn",
    Error = "error",
}