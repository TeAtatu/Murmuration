export type LogLevel = "error" | "warn" | "info";

export interface LogContext {
  source?: string;
  method?: string;
  path?: string;
  operation?: string;
  filePath?: string;
  manifestPath?: string;
  componentId?: string;
  filename?: string;
  action?: string;
  url?: string;
  errno?: string | number;
  [key: string]: string | number | undefined;
}

function formatLine(
  level: LogLevel,
  message: string,
  context?: LogContext,
  err?: unknown,
): string {
  const entry: Record<string, unknown> = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...context,
  };
  if (err instanceof Error) {
    entry.error = err.message;
    if (process.env.NODE_ENV !== "production") {
      entry.stack = err.stack;
    }
  } else if (err !== undefined) {
    entry.error = String(err);
  }
  return JSON.stringify(entry);
}

function write(level: LogLevel, message: string, context?: LogContext, err?: unknown) {
  const line = formatLine(level, message, context, err);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export const logger = {
  error(message: string, context?: LogContext, err?: unknown) {
    write("error", message, { source: "api", ...context }, err);
  },
  warn(message: string, context?: LogContext, err?: unknown) {
    write("warn", message, { source: "api", ...context }, err);
  },
  info(message: string, context?: LogContext) {
    write("info", message, { source: "api", ...context });
  },
};
