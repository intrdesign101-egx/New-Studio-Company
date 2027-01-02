/**
 * Graceful shutdown handler for service-kit.
 *
 * Pure TS: no framework imports. Runs shutdown tasks in order, respecting
 * a per-task timeout.
 */
export interface ShutdownTask {
  readonly name: string;
  readonly run: () => Promise<void>;
}

export interface ShutdownOptions {
  readonly timeoutMs?: number;
  readonly onShutdown?: (task: string) => void;
}

/** Run shutdown tasks in order, respecting timeout. */
export async function runShutdown(
  tasks: readonly ShutdownTask[],
  options: ShutdownOptions = {},
): Promise<{ readonly completed: readonly string[]; readonly failed: readonly string[] }> {
  const timeoutMs = options.timeoutMs ?? 10_000;
  const completed: string[] = [];
  const failed: string[] = [];
  for (const task of tasks) {
    let timer: NodeJS.Timeout | undefined;
    try {
      await Promise.race([
        task.run(),
        new Promise<never>(
          (_, reject) =>
            (timer = setTimeout(() => reject(new Error("shutdown timeout")), timeoutMs)),
        ),
      ]);
      completed.push(task.name);
      options.onShutdown?.(task.name);
    } catch {
      failed.push(task.name);
    } finally {
      clearTimeout(timer);
    }
  }
  return { completed, failed };
}
