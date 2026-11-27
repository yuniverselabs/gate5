import type postgres from "postgres";
type Artwork = {
  slug: string;
  title: string;
  description: string;
  installation: string;
  alt_text: string;
  method_summary: string;
  published_at: Date;
};
export function collection(
  sql: postgres.TransactionSql,
  page?: string,
  installation?: string,
): Promise<{
  items: Artwork[];
  total: number;
  pages: number;
  page: number;
  page_size: number;
}>;
export function artwork(
  sql: postgres.TransactionSql,
  slug: string,
): Promise<Artwork>;
