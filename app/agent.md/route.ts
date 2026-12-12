import { readFile } from "node:fs/promises";

export const dynamic = "force-static";
export async function GET() {
  return new Response(await readFile("skills/pane-ui/SKILL.md", "utf8"), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
