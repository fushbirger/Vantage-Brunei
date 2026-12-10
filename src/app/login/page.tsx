
import { redirect } from "next/navigation";
import { LoginScreen } from "@/components/LoginScreen";
import { getCurrentUser } from "@/lib/session";
import { getUsers } from "@/lib/queries";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  const user = await getCurrentUser();

  if (user) redirect("/groups");

  const users = getUsers();

  return <LoginScreen users={users} />;
}
