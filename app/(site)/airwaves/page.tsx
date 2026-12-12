import { AirwavesExample } from "@/examples/shared/AirwavesExample";
import { catalog } from "@/examples/shared/catalog";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "/airwaves",
  "Airwaves — Ambient radio",
  catalog.airwaves.description,
);
export default function AirwavesPage() {
  return (
    <main id="main">
      <AirwavesExample level={1} />
    </main>
  );
}
