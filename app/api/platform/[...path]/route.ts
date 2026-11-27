import { handle } from '@/server/dispatch.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request: Request, context: { params: Promise<{ path: string[] }> }) {
  return handle(request, (await context.params).path);
}
export const POST = GET;
