import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

type Row = Record<string, unknown>;

const DATA_DIR = resolve(process.cwd(), 'data');
const DATA_FILE = resolve(DATA_DIR, 'store.json');

interface Snapshot { tables: Record<string, Row[]>; seq: Record<string, number> }

let snapshot: Snapshot = { tables: {}, seq: {} };

export function configureStore(file = DATA_FILE): void {
  (globalThis as Record<string, unknown>).__geolensStoreFile = file;
}

function storeFile(): string {
  return (globalThis as Record<string, unknown>).__geolensStoreFile as string ?? DATA_FILE;
}

export function persist(): void {
  const file = storeFile();
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(snapshot, null, 2));
}

export function load(): void {
  const file = storeFile();
  if (existsSync(file)) {
    try { snapshot = JSON.parse(readFileSync(file, 'utf-8')) as Snapshot; }
    catch { snapshot = { tables: {}, seq: {} }; }
  }
}

export function resetStore(): void {
  snapshot = { tables: {}, seq: {} };
}

export function defineTable(name: string): void {
  if (!snapshot.tables[name]) snapshot.tables[name] = [];
  if (!snapshot.seq[name]) snapshot.seq[name] = 0;
}

export function insert<T extends Row>(table: string, row: T): T & { id: number } {
  defineTable(table);
  const id = ++snapshot.seq[table];
  const withId = { id, ...row };
  snapshot.tables[table].push(withId);
  return withId as T & { id: number };
}

export function all<T extends Row = Row>(table: string): (T & { id: number })[] {
  defineTable(table);
  return [...snapshot.tables[table]] as (T & { id: number })[];
}

export function find<T extends Row = Row>(
  table: string,
  predicate: (row: Row & { id: number }) => boolean,
): (T & { id: number })[] {
  return all<T>(table).filter(predicate) as (T & { id: number })[];
}

export function findOne<T extends Row = Row>(
  table: string,
  predicate: (row: Row & { id: number }) => boolean,
): (T & { id: number }) | undefined {
  return all<T>(table).find(predicate) as (T & { id: number }) | undefined;
}

export function update<T extends Row = Row>(table: string, id: number, patch: Partial<T>): (T & { id: number }) | undefined {
  const row = snapshot.tables[table]?.find((r) => r.id === id);
  if (!row) return undefined;
  Object.assign(row, patch);
  return row as T & { id: number };
}

export function remove(table: string, id: number): boolean {
  const idx = snapshot.tables[table]?.findIndex((r) => r.id === id) ?? -1;
  if (idx < 0) return false;
  snapshot.tables[table].splice(idx, 1);
  return true;
}

export function tableNames(): string[] {
  return Object.keys(snapshot.tables).sort();
}
