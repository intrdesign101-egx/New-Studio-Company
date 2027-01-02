/**
 * Transactional outbox Drizzle schema helper (ADR-0008).
 *
 * Pure TS: no ORM imports. Returns the canonical `outbox` table DDL so
 * services can apply it via their migration tooling without duplicating
 * the column definitions. Mirrors the OutboxRecord shape in outbox.ts.
 */
export interface OutboxColumn {
  readonly name: string;
  readonly sqlType: string;
  readonly nullable: boolean;
  readonly primaryKey?: boolean;
}

export const OUTBOX_COLUMNS: readonly OutboxColumn[] = [
  { name: "id", sqlType: "uuid", nullable: false, primaryKey: true },
  { name: "event_type", sqlType: "text", nullable: false },
  { name: "event_version", sqlType: "text", nullable: false },
  { name: "payload", sqlType: "jsonb", nullable: false },
  { name: "tenant_id", sqlType: "uuid", nullable: false },
  { name: "actor", sqlType: "jsonb", nullable: true },
  { name: "correlation_id", sqlType: "text", nullable: false },
  { name: "occurred_at", sqlType: "timestamptz", nullable: false },
  { name: "published_at", sqlType: "timestamptz", nullable: true },
  { name: "attempts", sqlType: "integer", nullable: false },
  { name: "last_error", sqlType: "text", nullable: true },
];

export function outboxCreateTableSql(tableName = "outbox"): string {
  const cols = OUTBOX_COLUMNS.map((c) => {
    const pk = c.primaryKey ? " PRIMARY KEY" : "";
    const nullability = c.nullable ? "" : " NOT NULL";
    const def = c.name === "attempts" ? " DEFAULT 0" : "";
    return `  ${c.name} ${c.sqlType}${nullability}${def}${pk}`;
  }).join(",\n");
  return `CREATE TABLE IF NOT EXISTS ${tableName} (\n${cols}\n);`;
}

export function outboxIndexSql(tableName = "outbox"): string {
  return `CREATE INDEX IF NOT EXISTS ${tableName}_published_at_idx ON ${tableName} (published_at) WHERE published_at IS NULL;`;
}
