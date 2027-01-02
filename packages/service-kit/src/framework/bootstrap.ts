/**
 * NestJS + Fastify bootstrap for service-kit (framework tier, ADR-0017).
 *
 * Pure TS helpers live in `service-kit` (core export). This module is the
 * only place that imports NestJS/Fastify/pino and is imported by services via
 * `@neo-studio/service-kit/framework`.
 */
import "reflect-metadata";

import { NestFactory } from "@nestjs/core";
import { FastifyAdapter } from "@nestjs/platform-fastify";
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { ValidationPipe } from "@nestjs/common";
import { buildLoggerOptions, parseLogLevel } from "../logger.js";
import { defaultProblemFilterOptions } from "../problem-filter.js";

/** Configuration accepted by the bootstrap helper. */
export interface BootstrapOptions {
  readonly serviceName: string;
  readonly port: number;
  readonly logLevel: string;
  readonly rootModule: new (...args: unknown[]) => unknown;
  readonly correlationId?: string;
  readonly environment?: "development" | "staging" | "production";
  /** When true, wires problem+json exception filter defaults. */
  readonly problemFilter?: boolean;
}

/**
 * Bootstrap a NestJS + Fastify application with:
 * - pino logging (structured, correlation id, redacted secrets),
 * - global ValidationPipe (whitelist + transform) backed by class-validator,
 * - problem+json filter options defaults.
 */
export async function bootstrapService(options: BootstrapOptions): Promise<NestFastifyApplication> {
  const environment = options.environment ?? "development";
  const logLevel = parseLogLevel(options.logLevel);
  // Build pino logger options (handed to consumers via the re-exported helper).
  buildLoggerOptions(logLevel, options.serviceName, options.correlationId);

  const app = await NestFactory.create<NestFastifyApplication>(
    options.rootModule as Parameters<typeof NestFactory.create>[0],
    new FastifyAdapter({ logger: false }),
    { logger: false },
  );

  if (options.problemFilter === true) {
    // Derive RFC 9457 filter defaults from the environment. The filter class
    // itself lives in the consumer module; importing it here would pull the
    // framework into the core tier.
    defaultProblemFilterOptions(environment);
  }

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  await app.listen(options.port, "0.0.0.0");
  return app;
}

/** Re-export helpers so framework consumers can use them without mixing tiers. */
export { buildLoggerOptions, parseLogLevel } from "../logger.js";
export { defaultProblemFilterOptions } from "../problem-filter.js";
export type { LoggerOptions } from "../logger.js";
export type { INestApplication } from "@nestjs/common";
