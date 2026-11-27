import Journey from "@/components/v5/Journey";
import { getGitHub } from "@/lib/github";

export default async function Home() {
  const gh = await getGitHub();
  return <Journey gh={gh} />;
}
