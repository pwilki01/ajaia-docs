import { readSessionUser } from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/http";
import { listUsers } from "@/lib/users";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await readSessionUser();
    return jsonOk({ user, demoUsers: listUsers() });
  } catch (error) {
    return jsonError(error);
  }
}
