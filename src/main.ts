import { pathToFileURL } from "node:url";
import { Application } from "./app.js";
import { logger } from "./logger/index.js";

export enum Delays {
  Short = 500,
  Medium = 2000,
  Long = 5000,
}

function delayedHello(
  name: string,
  delay: number = Delays.Medium,
): Promise<string> {
  return new Promise((resolve: (value: string) => void) =>
    setTimeout(() => resolve(`Hello, ${name}`), delay),
  );
}

export async function greeter(name: string): Promise<string> {
  return delayedHello(name, Delays.Long);
}

export async function run(): Promise<void> {
  const application = new Application();
  let stopping = false;
  let heartbeat: NodeJS.Timeout | undefined;

  const stop = async (): Promise<void> => {
    if (stopping) return;
    stopping = true;
    await application.stop();
    if (heartbeat) clearInterval(heartbeat);
  };

  process.once("SIGINT", () => void stop());
  process.once("SIGTERM", () => void stop());

  await application.start();
  logger.info("Standalone user simulation is running");
  heartbeat = setInterval(() => undefined, 60_000);
}

const isEntrypoint =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isEntrypoint) {
  run().catch((error) => {
    logger.error("Standalone user simulation failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    process.exitCode = 1;
  });
}
