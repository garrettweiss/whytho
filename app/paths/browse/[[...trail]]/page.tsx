import Site from "../../_browse/site";
import { redirect } from "next/navigation";
export default async function Browse({
  params,
  searchParams,
}: {
  params: Promise<{ trail?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { trail } = await params;
  if (!trail?.length) {
    const query = new URLSearchParams();
    for (const [k, v] of Object.entries(await searchParams))
      if (v) for (const value of [v].flat()) query.append(k, value);
    redirect(query.size ? "/?" + query : "/");
  }
  return <Site trail={trail} searchParams={searchParams} />;
}
