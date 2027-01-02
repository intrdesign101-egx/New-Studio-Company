import "reflect-metadata";

import { NestFactory } from "@nestjs/core";
import { FastifyAdapter } from "@nestjs/platform-fastify";
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { Module, ValidationPipe } from "@nestjs/common";
import { buildLoggerOptions, parseLogLevel } from "../logger.js";
import { defaultProblemFilterOptions } from "../problem-filter.js";
import { ProblemExceptionFilter } from "./problem-exception-filter.js";
import { IdempotencyInterceptor } from "./idempotency-interceptor.js";
import { HealthController } from "./health.controller.js";

export interface BootstrapOptions {
  readonly serviceName: string;
  readonly port: number;
  readonly logLevel: string;
  readonly rootModule: new (...args: unknown[]) => unknown;
  readonly correlationId?: string;
  readonly environment?: "development" | "staging" | "production";
  readonly problemFilter?: boolean;
  readonly idempotency?: boolean;
}

export async function bootstrapService(options: BootstrapOptions): Promise<NestFastifyApplication> {
  const environment = options.environment ?? "development";
  const logLevel = parseLogLevel(options.logLevel);
  const loggerOptions = buildLoggerOptions(logLevel, options.serviceName, options.correlationId);

  @Module({
    imports: [options.rootModule as never],
    controllers: [HealthController],
  })
  class BootstrapModule {}

  const app = await NestFactory.create<NestFastifyApplication>(
    BootstrapModule,
    new FastifyAdapter({ logger: loggerOptions as never }),
    { logger: false },
  );

  if (options.problemFilter !== false) {
    app.useGlobalFilters(new ProblemExceptionFilter());
    defaultProblemFilterOptions(environment);
  }

  if (options.idempotency !== false) {
    app.useGlobalInterceptors(new IdempotencyInterceptor());
  }

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.enableShutdownHooks();

  await app.listen(options.port, "0.0.0.0");
  return app;
}

export { buildLoggerOptions, parseLogLevel } from "../logger.js";
export { defaultProblemFilterOptions } from "../problem-filter.js";
export type { LoggerOptions } from "../logger.js";
export type { INestApplication } from "@nestjs/common";
