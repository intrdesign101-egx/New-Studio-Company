import "reflect-metadata";

import { NestFactory } from "@nestjs/core";
import { FastifyAdapter } from "@nestjs/platform-fastify";
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { Module } from "@nestjs/common";
import { buildLoggerOptions, parseLogLevel } from "../logger.js";
import { defaultProblemFilterOptions } from "../problem-filter.js";
import { ensureCorrelationId } from "../request-context.js";
import { ProblemExceptionFilter } from "./problem-exception-filter.js";
import { IdempotencyInterceptor } from "./idempotency-interceptor.js";
import { createHealthController, type ReadinessProbe } from "./health.controller.js";

export interface BootstrapOptions {
  readonly serviceName: string;
  readonly port: number;
  readonly logLevel: string;
  readonly rootModule: new (...args: unknown[]) => unknown;
  readonly correlationId?: string;
  readonly environment?: "development" | "staging" | "production";
  readonly problemFilter?: boolean;
  readonly idempotency?: boolean;
  /** Dependencies that `/health/ready` must reach (database, broker, ...). */
  readonly readinessProbes?: readonly ReadinessProbe[];
}

const SAFE_REQUEST_ID = /^[A-Za-z0-9._-]{1,128}$/;

/** Reuse the caller's request id when it is safe to log, otherwise create one. */
function requestId(headers: Record<string, unknown>): string {
  const incoming = headers["x-correlation-id"] ?? headers["x-request-id"];
  const safe: Record<string, string> =
    typeof incoming === "string" && SAFE_REQUEST_ID.test(incoming)
      ? { "x-request-id": incoming }
      : {};
  return ensureCorrelationId(safe).correlationId;
}

export async function bootstrapService(options: BootstrapOptions): Promise<NestFastifyApplication> {
  const environment = options.environment ?? "development";
  const logLevel = parseLogLevel(options.logLevel);
  const loggerOptions = buildLoggerOptions(logLevel, options.serviceName, options.correlationId);

  @Module({
    imports: [options.rootModule as never],
    controllers: [createHealthController(options.readinessProbes)],
  })
  class BootstrapModule {}

  const app = await NestFactory.create<NestFastifyApplication>(
    BootstrapModule,
    new FastifyAdapter({
      logger: loggerOptions as never,
      requestIdHeader: false,
      genReqId: (request: { headers: Record<string, unknown> }): string =>
        requestId(request.headers),
    }),
    { logger: false },
  );

  app
    .getHttpAdapter()
    .getInstance()
    .addHook("onRequest", (request, reply, done) => {
      void reply.header("x-request-id", request.id);
      void reply.header("x-correlation-id", request.id);
      done();
    });

  if (options.problemFilter !== false) {
    app.useGlobalFilters(new ProblemExceptionFilter());
    defaultProblemFilterOptions(environment);
  }

  if (options.idempotency !== false) {
    app.useGlobalInterceptors(new IdempotencyInterceptor());
  }

  app.enableShutdownHooks();

  await app.listen(options.port, "0.0.0.0");
  return app;
}

export { buildLoggerOptions, parseLogLevel } from "../logger.js";
export { defaultProblemFilterOptions } from "../problem-filter.js";
export type { LoggerOptions } from "../logger.js";
export type { INestApplication } from "@nestjs/common";
