import { exampleIds, isExample } from "@/examples/shared/catalog";
import { exampleMarkdown } from "@/lib/exampleSource";

export const dynamic = "force-static";
export const dynamicParams = false;
export function generateStaticParams() {
  return exampleIds.map((example) => ({ example }));
}
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ example: string }> },
) {
  const { example } = await params;
  if (!isExample(example)) return new Response(null, { status: 404 });
  return new Response(await exampleMarkdown(example), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
