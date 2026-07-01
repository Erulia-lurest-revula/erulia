/**
 * Reads required environment variables, failing loudly with a named error if
 * one is missing. Never returns a placeholder or invented value — a missing
 * secret must surface as an error, not a silent default.
 */
export class MissingEnvError extends Error {
  constructor(name: string) {
    super(`Missing required environment variable: ${name}`);
    this.name = "MissingEnvError";
  }
}

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (value === undefined || value.length === 0) {
    throw new MissingEnvError(name);
  }
  return value;
}
