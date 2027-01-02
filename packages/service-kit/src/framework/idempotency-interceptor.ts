/**
 * NestJS interceptor for idempotency.
 *
 * Framework tier (ADR-0017): imports NestJS, uses core idempotency logic.
 */
import { HttpException } from "@nestjs/common";
import type { NestInterceptor, ExecutionContext, CallHandler } from "@nestjs/common";
import { Observable, from } from "rxjs";
import { switchMap } from "rxjs";

import {
  InMemoryIdempotencyStore,
  type IdempotencyStore,
  hashPayload,
  isValidIdempotencyKey,
  idempotencyConflictProblem,
  idempotencyInProgressProblem,
} from "../idempotency.js";
import { problemJson } from "@neo-studio/contracts";

/** Scope a client idempotency key by authenticated identity + method + route.
 *
 * Two different users sending the same key get independent records, and the
 * same user cannot reuse a key across routes. Identity is taken from the
 * authenticated request context only (never from a client header).
 */
export function scopeIdempotencyKey(
  identity: { readonly tenantId?: string; readonly id?: string; readonly sub?: string } | undefined,
  method: string,
  route: string,
  clientKey: string,
): string {
  const tenantId = identity?.tenantId ?? "anon";
  const userId = identity?.id ?? identity?.sub ?? "anon";
  return `${tenantId}:${userId}:${method}:${route}:${clientKey}`;
}

export interface IdempotencyInterceptorOptions {
  readonly store?: IdempotencyStore;
  readonly headerNames?: readonly string[];
  readonly skipSafeMethods?: boolean;
}

export class IdempotencyInterceptor implements NestInterceptor {
  private readonly store: IdempotencyStore;
  private readonly headerNames: readonly string[];
  private readonly skipSafeMethods: boolean;

  constructor(options: IdempotencyInterceptorOptions = {}) {
    this.store = options.store ?? new InMemoryIdempotencyStore();
    this.headerNames = options.headerNames ?? ["idempotency-key", "x-idempotency-key"];
    this.skipSafeMethods = options.skipSafeMethods ?? true;
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest() as {
      method: string;
      url?: string;
      route?: { path?: string };
      headers: Record<string, string>;
      body?: unknown;
      user?: { tenantId?: string; id?: string; sub?: string };
    };

    if (this.skipSafeMethods && ["GET", "HEAD", "OPTIONS"].includes(request.method)) {
      return next.handle();
    }

    const clientKey = this.extractKey(request.headers);
    if (!clientKey) return next.handle();

    const userId = request.user?.id ?? request.user?.sub;

    // Scope the idempotency record by authenticated identity (tenant + user)
    // + method + route + client key. Identity comes from the authenticated
    // request context, never from a client-supplied header.
    const route = request.route?.path ?? request.url ?? "";
    const key = scopeIdempotencyKey(request.user, request.method, route, clientKey);

    if (!isValidIdempotencyKey(clientKey)) {
      const err = problemJson(400, "INVALID_IDEMPOTENCY_KEY", "Invalid Idempotency Key", {
        detail: "Idempotency key must be a valid UUID or base64url string",
      });
      return from(Promise.reject(new HttpException(err, 400)));
    }

    // Without an authenticated identity, callers cannot be told apart, so a
    // stored response must never be replayed: run the handler every time.
    if (userId === undefined) return next.handle();

    const payloadHash = hashPayload(request.body ?? null);

    return from(this.store.check(key, payloadHash)).pipe(
      switchMap((result) => {
        if (result.status === "in-progress") {
          return from(Promise.reject(new HttpException(idempotencyInProgressProblem(key), 409)));
        }
        if (result.status === "conflict") {
          return from(Promise.reject(new HttpException(idempotencyConflictProblem(key), 409)));
        }
        if (result.status === "replay") {
          return from(Promise.resolve(result.record.response));
        }
        // new: reserve then execute
        return from(this.store.reserve(key, payloadHash)).pipe(
          switchMap((reserveResult) => {
            if (reserveResult.status === "in-progress") {
              return from(
                Promise.reject(new HttpException(idempotencyInProgressProblem(key), 409)),
              );
            }
            if (reserveResult.status === "conflict") {
              return from(Promise.reject(new HttpException(idempotencyConflictProblem(key), 409)));
            }
            if (reserveResult.status === "replay") {
              return from(Promise.resolve(reserveResult.record.response));
            }
            return next.handle().pipe(
              // store on success
              (source) =>
                new Observable<unknown>((subscriber) => {
                  source.subscribe({
                    next: (v) => {
                      void this.store.store(key, payloadHash, v, 200);
                      subscriber.next(v);
                    },
                    error: (e) => {
                      void this.store.release(key, payloadHash);
                      subscriber.error(e);
                    },
                    complete: () => subscriber.complete(),
                  });
                }),
            );
          }),
        );
      }),
    );
  }

  /** Test-only accessor for the header extraction logic. */
  extractKeyForTest(headers: Record<string, string>): string | undefined {
    return this.extractKey(headers);
  }

  private extractKey(headers: Record<string, string>): string | undefined {
    let found: string | undefined;
    for (const name of this.headerNames) {
      const value = headers[name.toLowerCase()];
      if (value !== undefined && value !== "") {
        found = value;
        break;
      }
    }
    return found;
  }
}
