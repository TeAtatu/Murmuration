export function logUi(
  level: "error" | "warn",
  message: string,
  context?: Record<string, unknown>,
  err?: unknown,
) {
  const entry = {
    timestamp: new Date().toISOString(),
    source: "ui",
    level,
    message,
    ...context,
    ...(err instanceof Error
      ? { error: err.message, stack: err.stack }
      : err !== undefined
        ? { error: String(err) }
        : {}),
  };
  if (level === "error") console.error("[Expectations]", entry);
  else console.warn("[Expectations]", entry);
}
