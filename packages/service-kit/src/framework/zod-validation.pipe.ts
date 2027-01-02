import { HttpException, type PipeTransform } from "@nestjs/common";
import { problemJson } from "@neo-studio/contracts";
import type { z } from "zod";

/** Validates a request body with Zod. Unknown keys are rejected (§0.3). */
export class ZodValidationPipe<S extends z.ZodRawShape> implements PipeTransform {
  private readonly schema: z.ZodObject<S>;

  constructor(schema: z.ZodObject<S>) {
    this.schema = schema;
  }

  transform(value: unknown): unknown {
    const result = this.schema.strict().safeParse(value);
    if (result.success) return result.data;
    const invalidParams = result.error.issues.map((issue) => ({
      name: issue.path.join(".") || "body",
      reason: issue.message,
    }));
    throw new HttpException(
      problemJson(400, "INVALID_INPUT", "Invalid Input", { invalidParams }),
      400,
    );
  }
}
