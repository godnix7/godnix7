import Site from "@/components/v4/Site";
import { getGitHub } from "@/lib/github";

export default async function Home() {
  const gh = await getGitHub();
  return <Site gh={gh} />;
}
