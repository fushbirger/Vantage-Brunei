
import { redirect } from "next/navigation";
import { LoginScreen } from "@/components/LoginScreen";
import { getCurrentUser } from "@/lib/session";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  const user = await getCurrentUser();

  if (user) redirect("/groups");

  return <LoginScreen />;
}
