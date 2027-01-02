/**
 * Shared service configuration validation.
 *
 * Zod schema + loader for service configuration. Pure TS: no framework imports.
 */
import { z } from "zod";

/** Service configuration shape validated at startup. */
export interface ServiceConfig {
  readonly apiUrl: string;
  readonly environment: "development" | "staging" | "production";
  readonly port: number;
  readonly logLevel: "debug" | "info" | "warn" | "error";
}

/** Zod schema for service configuration. */
export const ServiceConfigSchema = z.object({
  apiUrl: z.string().url(),
  environment: z.enum(["development", "staging", "production"]),
  port: z.coerce.number().int().min(1).max(65535).default(3000),
  logLevel: z.enum(["debug", "info", "warn", "error"]).default("info"),
});

/** Validate and normalize raw config (e.g. from env vars) into ServiceConfig. */
export function loadServiceConfig(input: unknown): ServiceConfig {
  return ServiceConfigSchema.parse(input);
}
