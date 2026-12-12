import { Catalogue } from "./catalogue";
import { aisles } from "./market";
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; aisle?: string }>;
}) {
  const { q, aisle } = await searchParams;
  return (
    <Catalogue
      query={typeof q === "string" ? q.slice(0, 80) : ""}
      department={aisles.find((a) => a === aisle) || aisles[0]}
    />
  );
}
