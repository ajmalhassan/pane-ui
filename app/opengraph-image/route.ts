// Keep the stable URL used by pageMetadata. A file-based image in a route
// group gets a hashed URL, and a root image also applies to unrelated pages.
import Image from "./image";

export const dynamic = "force-static";
export function GET() {
  return Image();
}
