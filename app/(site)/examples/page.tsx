import { exampleIds } from "@/examples/shared/catalog";
import { ExampleGallery } from "@/components/site/ExampleGallery";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { SiteHeader, SiteFooter } from "@/components/site/SiteHeader";
import { Glyph } from "@/components/site/Glyph";
import styles from "@/components/site/site.module.css";
export const metadata = pageMetadata(
  "/examples",
  "React component examples — Pane UI",
  "Explore React dashboards, a portfolio, a blog and interactive tile layouts. Every Pane UI example includes the complete source.",
);
export default function ExamplesPage() {
  return (
    <div className={styles.site}>
      <SiteHeader />
      <main id="main">
        <div className={styles.pageHeading}>
          <p className={styles.eyebrow}>PATTERNS YOU CAN BUILD ON</p>
          <h1>playable examples.</h1>
          <p>
            {exampleIds.length} React apps. Explore a working example, copy a
            file or open the complete source as Markdown.
          </p>
        </div>
        <div className={styles.gallery}>
          <ExampleGallery />
          <div className={styles.starter}>
            <Glyph name="code" />
            <div>
              <h2>Plain React. Ready to run.</h2>
              <p>
                The Vite starter in <code>examples/vite</code> uses these same
                example components and the actual library package.
              </p>
            </div>
            <Link
              href="https://github.com/ajmalhassan/pane-ui/tree/main/examples/vite"
              className={styles.secondaryLink}
            >
              Run the starter →
            </Link>
          </div>
          <div className={styles.starter}>
            <Glyph name="code" />
            <div>
              <h2>Plum Market</h2>
              <p>
                Run a Next.js grocery store locally. Shop by aisle, fill a cart
                and recover when only one loaf is left.
              </p>
            </div>
            <Link
              href="https://github.com/ajmalhassan/pane-ui/tree/main/examples/next"
              className={styles.secondaryLink}
            >
              Get the Next.js example →
            </Link>
          </div>
          <div className={styles.starter}>
            <Glyph name="people" />
            <div>
              <h2>The bigger picture.</h2>
              <p>
                A Windows Phone recreation: Start, People, Messages, Photos, and
                Settings.
              </p>
            </div>
            <Link href="/phone" className={styles.secondaryLink}>
              Explore the phone ↗
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
