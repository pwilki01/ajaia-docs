import { assertSameOrigin, requireUser } from "@/lib/auth";
import { addComment, deleteComment, listComments } from "@/lib/collaboration";
import { AppError } from "@/lib/errors";
import { jsonError, jsonOk, readJson } from "@/lib/http";
import { commentSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    return jsonOk({ comments: listComments(id, user.id) });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const { id } = await context.params;
    const body = commentSchema.parse(await readJson(request));
    return jsonOk({ comments: addComment(id, user.id, body.body) }, 201);
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const { id } = await context.params;
    const commentId = new URL(request.url).searchParams.get("commentId")?.trim();
    if (!commentId) {
      throw new AppError("Choose a comment to delete.", 400, "invalid");
    }
    return jsonOk({ comments: deleteComment(id, commentId, user.id) });
  } catch (error) {
    return jsonError(error);
  }
}
