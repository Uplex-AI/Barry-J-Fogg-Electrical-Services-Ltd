import { neon, type NeonQueryFunction } from '@neondatabase/serverless';

export const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS records (
    collection TEXT NOT NULL,
    id TEXT NOT NULL,
    data TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (collection, id)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_records_collection ON records (collection)`,
];

export interface Db {
  readonly mode: 'neon' | 'memory';
  init(): Promise<void>;
  ping(): Promise<void>;
  list(collection: string): Promise<Record<string, unknown>[]>;
  get(collection: string, id: string): Promise<Record<string, unknown> | null>;
  put(collection: string, id: string, data: Record<string, unknown>): Promise<void>;
  insertIfAbsent(collection: string, id: string, data: Record<string, unknown>): Promise<boolean>;
  remove(collection: string, id: string): Promise<void>;
}

function clone(data: Record<string, unknown>): Record<string, unknown> {
  return JSON.parse(JSON.stringify(data)) as Record<string, unknown>;
}

function parseRow(value: unknown): Record<string, unknown> {
  if (typeof value === 'string') return JSON.parse(value) as Record<string, unknown>;
  if (value && typeof value === 'object') return clone(value as Record<string, unknown>);
  throw new Error('Stored record was not JSON.');
}

export class MemoryDb implements Db {
  readonly mode = 'memory' as const;
  private readonly tables = new Map<string, Map<string, Record<string, unknown>>>();

  async init(): Promise<void> {
    /* The schema is implicit. Seed data is inserted by the repository. */
  }

  async ping(): Promise<void> {
    /* In-memory store is available for the life of this process. */
  }

  private table(collection: string): Map<string, Record<string, unknown>> {
    let existing = this.tables.get(collection);
    if (!existing) {
      existing = new Map();
      this.tables.set(collection, existing);
    }
    return existing;
  }

  async list(collection: string): Promise<Record<string, unknown>[]> {
    return [...this.table(collection).values()].map((row) => clone(row));
  }

  async get(collection: string, id: string): Promise<Record<string, unknown> | null> {
    const row = this.table(collection).get(id);
    return row ? clone(row) : null;
  }

  async put(collection: string, id: string, data: Record<string, unknown>): Promise<void> {
    this.table(collection).set(id, clone({ ...data, id }));
  }

  async insertIfAbsent(collection: string, id: string, data: Record<string, unknown>): Promise<boolean> {
    const table = this.table(collection);
    if (table.has(id)) return false;
    table.set(id, clone({ ...data, id }));
    return true;
  }

  async remove(collection: string, id: string): Promise<void> {
    this.table(collection).delete(id);
  }
}

export class NeonDb implements Db {
  readonly mode = 'neon' as const;
  private readonly sql: NeonQueryFunction<false, false>;

  constructor(databaseUrl: string) {
    this.sql = neon(databaseUrl);
  }

  async init(): Promise<void> {
    for (const statement of SCHEMA_STATEMENTS) {
      await this.sql.query(statement);
    }
  }

  async ping(): Promise<void> {
    await this.sql.query('SELECT 1 AS ok');
  }

  async list(collection: string): Promise<Record<string, unknown>[]> {
    const rows = await this.sql.query('SELECT data FROM records WHERE collection = $1', [collection]);
    return rows.map((row) => parseRow((row as { data: unknown }).data));
  }

  async get(collection: string, id: string): Promise<Record<string, unknown> | null> {
    const rows = await this.sql.query('SELECT data FROM records WHERE collection = $1 AND id = $2', [collection, id]);
    const first = rows[0] as { data: unknown } | undefined;
    return first ? parseRow(first.data) : null;
  }

  async put(collection: string, id: string, data: Record<string, unknown>): Promise<void> {
    const stored = clone({ ...data, id });
    await this.sql.query(
      `INSERT INTO records (collection, id, data, updated_at)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (collection, id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at`,
      [collection, id, JSON.stringify(stored), new Date().toISOString()],
    );
  }

  async insertIfAbsent(collection: string, id: string, data: Record<string, unknown>): Promise<boolean> {
    const stored = clone({ ...data, id });
    const rows = await this.sql.query(
      `INSERT INTO records (collection, id, data, updated_at)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (collection, id) DO NOTHING
       RETURNING id`,
      [collection, id, JSON.stringify(stored), new Date().toISOString()],
    );
    return rows.length > 0;
  }

  async remove(collection: string, id: string): Promise<void> {
    await this.sql.query('DELETE FROM records WHERE collection = $1 AND id = $2', [collection, id]);
  }
}
