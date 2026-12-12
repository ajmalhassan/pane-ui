import { readFile } from "node:fs/promises";

export const dynamic = "force-static";
export async function GET() {
  return new Response(await readFile("packages/react/dist/api.json", "utf8"), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}
