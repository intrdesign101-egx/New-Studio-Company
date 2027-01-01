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
import { ValidationPipe } from "@nestjs/common";
import type { NestFastifyApplication } from "@nestjs/platform-fastify";

/** Configuration accepted by the bootstrap helper. */
export interface BootstrapOptions {
  readonly serviceName: string;
  readonly port: number;
  readonly logLevel: string;
  readonly rootModule: new (...args: unknown[]) => unknown;
  readonly correlationId?: string;
}

/**
 * Bootstrap a NestJS + Fastify application with:
 * - pino logging options (structured, correlation id, redacted secrets),
 * - global ValidationPipe (whitelist + transform),
 * - default problem+json filter options.
 *
 * The actual pino instance and problem+json exception filter are wired by the
 * service using `buildLoggerOptions` and `toProblemDetails` from service-kit core.
 */
export async function bootstrapService(options: BootstrapOptions): Promise<NestFastifyApplication> {
  const app = await NestFactory.create<NestFastifyApplication>(
    options.rootModule as Parameters<typeof NestFactory.create>[0],
    new FastifyAdapter({ logger: false }),
    { logger: false },
  );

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
