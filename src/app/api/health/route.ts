import { getDb } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    getDb().prepare("SELECT 1 AS ok").get();
    return jsonOk({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
