import type { Metadata } from "next";
import Site from "./paths/_browse/site";
import BrowseLayout from "./paths/layout";
export const revalidate = 300;
export const metadata: Metadata = {
  title: "WhyTho? Find a politician. Ask a question.",
  description:
    "Find U.S. politicians by name, state, or office. Ask questions, vote for the ones you want answered, and see their official responses.",
};

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <BrowseLayout>
      <Site searchParams={searchParams} />
    </BrowseLayout>
  );
}
