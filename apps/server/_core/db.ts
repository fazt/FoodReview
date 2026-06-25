import { createClient, type Client, type ResultSet } from "@libsql/client/web";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "../db/schema";
import { env } from "./env";

export type DatabaseErrorCode =
  | "DATABASE_UNCONFIGURED"
  | "DATABASE_QUERY_FAILED";

export class DatabaseError extends Error {
  constructor(
    readonly code: DatabaseErrorCode,
    message: string,
    readonly status = 500
  ) {
    super(message);
    this.name = "DatabaseError";
  }
}

export type SqlArgs = Array<string | number | bigint | boolean | null>;
export type QueryResult = ResultSet;

let client: Client | null = null;
let db: LibSQLDatabase<typeof schema> | null = null;
type FetchInput = Parameters<typeof fetch>[0];

export function isDatabaseConfigured() {
  return Boolean(env.SKYBASE_DB_ENDPOINT && env.SKYBASE_DB_TOKEN && env.SKYBASE_DB_NAMESPACE);
}

function assertConfigured() {
  if (!isDatabaseConfigured()) {
    throw new DatabaseError("DATABASE_UNCONFIGURED", "Skybase database runtime env is not configured", 503);
  }
}

function getClient() {
  assertConfigured();

  if (!client) {
    client = createClient({
      url: env.SKYBASE_DB_ENDPOINT,
      authToken: env.SKYBASE_DB_TOKEN,
      fetch: createNamespaceFetch(env.SKYBASE_DB_NAMESPACE)
    });
  }

  return client;
}

export function getDb() {
  assertConfigured();

  if (!db) {
    db = drizzle(getClient(), { schema });
  }

  return db;
}

function mapLibsqlError(error: unknown): DatabaseError {
  if (error instanceof DatabaseError) {
    return error;
  }

  const message = error instanceof Error ? error.message : "Skybase database query failed";
  return new DatabaseError("DATABASE_QUERY_FAILED", message, 502);
}

export async function checkDatabaseHealth() {
  await executeSql("select 1 as ok");
  return { ok: true };
}

export async function executeSql(sql: string, args?: SqlArgs): Promise<QueryResult> {
  try {
    return await getClient().execute({ sql, args });
  } catch (error) {
    throw mapLibsqlError(error);
  }
}

function createNamespaceFetch(namespace: string) {
  return (input: FetchInput, init?: RequestInit) => {
    if (!namespace) {
      return fetch(input, init);
    }

    if (input instanceof Request) {
      const headers = new Headers(input.headers);
      headers.set("x-namespace", namespace);
      return fetch(new Request(input, { headers }));
    }

    const headers = new Headers(init?.headers);
    headers.set("x-namespace", namespace);
    return fetch(input, { ...init, headers });
  };
}
