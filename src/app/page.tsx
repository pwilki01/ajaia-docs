import { Dashboard } from "@/components/Dashboard";
import { LoginScreen } from "@/components/LoginScreen";
import { readSessionUser } from "@/lib/auth";
import { listUsers } from "@/lib/users";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await readSessionUser();
  const demoUsers = listUsers();
  if (!user) return <LoginScreen demoUsers={demoUsers} />;
  return <Dashboard key={user.id} user={user} demoUsers={demoUsers} />;
}
