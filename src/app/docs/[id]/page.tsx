import { EditorWorkspace } from "@/components/EditorWorkspace";
import { LoginScreen } from "@/components/LoginScreen";
import { readSessionUser } from "@/lib/auth";
import { listUsers } from "@/lib/users";

export const dynamic = "force-dynamic";

export default async function DocumentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await readSessionUser();
  const demoUsers = listUsers();
  if (!user) return <LoginScreen demoUsers={demoUsers} />;
  return (
    <EditorWorkspace
      key={`${user.id}:${id}`}
      documentId={id}
      user={user}
      demoUsers={demoUsers}
    />
  );
}
