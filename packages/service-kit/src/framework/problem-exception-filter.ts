import { Catch, HttpException, type ExceptionFilter, type ArgumentsHost } from "@nestjs/common";
import { toProblemDetails } from "../problem-filter.js";

@Catch()
export class ProblemExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<{
      status: (code: number) => { send: (body: unknown) => void };
      header: (name: string, value: string) => unknown;
    }>();
    const status = exception instanceof HttpException ? exception.getStatus() : undefined;
    const problem = toProblemDetails(exception, status);
    response.header("content-type", "application/problem+json");
    response.status(problem.status).send(problem);
  }
}
