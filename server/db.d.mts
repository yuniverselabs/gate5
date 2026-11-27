import type postgres from "postgres";
export function transaction<T>(
  fn: (sql: postgres.TransactionSql) => Promise<T>,
): Promise<T>;
export class HttpError extends Error {
  status: number;
}
