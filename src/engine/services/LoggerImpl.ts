import type { Logger } from "./Logger";

export class ConsoleLogger implements Logger {
  debug(message: string, meta?: Record<string, unknown>): void {
    if (shouldLogDebug()) {
      write("debug", message, meta);
    }
  }

  info(message: string, meta?: Record<string, unknown>): void {
    write("info", message, meta);
  }

  warn(message: string, meta?: Record<string, unknown>): void {
    write("warn", message, meta);
  }

  error(message: string, meta?: Record<string, unknown>): void {
    write("error", message, meta);
  }
}

export class NullLogger implements Logger {
  debug(): void {}
  info(): void {}
  warn(): void {}
  error(): void {}
}

function shouldLogDebug(): boolean {
  return import.meta.env.DEV;
}

function write(
  level: "debug" | "info" | "warn" | "error",
  message: string,
  meta?: Record<string, unknown>
): void {
  const prefix = `[engine:${level}] ${message}`;

  if (meta && Object.keys(meta).length > 0) {
    console[level === "debug" ? "log" : level](prefix, meta);
    return;
  }

  console[level === "debug" ? "log" : level](prefix);
}
