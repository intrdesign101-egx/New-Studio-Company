/**
 * Framework-tier export for service-kit (ADR-0017).
 *
 * Anything that imports NestJS / Fastify / pino MUST live here so the core
 * `service-kit` entry stays pure TS. Services import via `@neo-studio/service-kit/framework`.
 */
export * from "./bootstrap.js";
