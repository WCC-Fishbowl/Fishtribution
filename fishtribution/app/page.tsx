import { redirect} from "next/navigation";
import { authServer } from "@/lib/auth/guard"

export default async function SplashPage() {
  await authServer(true);
  redirect('/home');
}
