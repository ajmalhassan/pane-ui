import { notFound } from "next/navigation";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import { SiteHeader, SiteFooter } from "@/components/site/SiteHeader";
import { ExampleSource } from "@/components/site/ExampleSource";
import { catalog, exampleIds, isExample } from "@/examples/shared/catalog";
import { PinExample } from "@/components/site/PinExample";
import { SiteDemo } from "@/components/site/SiteDemo";
import styles from "@/components/site/site.module.css";

export const dynamicParams = false;
export function generateStaticParams() {
  return exampleIds.map((example) => ({ example }));
}
type Props = { params: Promise<{ example: string }> };
export async function generateMetadata({ params }: Props) {
  const { example } = await params;
  if (!isExample(example)) notFound();
  const item = catalog[example];
  return pageMetadata(
    "/examples/" + example,
    item.name + " example — Pane UI",
    item.description,
  );
}
export default async function ExamplePage({ params }: Props) {
  const { example } = await params;
  if (!isExample(example)) notFound();
  const item = catalog[example];

  return (
    <div className={styles.site}>
      <SiteHeader />
      <main id="main">
        <div className={styles.pageHeading}>
          <Link href="/examples">← All examples</Link>
          <p className={styles.eyebrow}>{item.name.toUpperCase()}</p>
          <h1>{item.title}</h1>
          <p>
            {example === "airwaves" && (
              <Link href="/airwaves">Open Airwaves full screen ↗ </Link>
            )}
            {item.description} <a href="#source">View source ↓</a>
            {example !== "start" && <PinExample example={example} />}
          </p>
        </div>
        {example !== "start" ? (
          <div className={styles.demoSurface}>
            <SiteDemo id={example} />
          </div>
        ) : (
          <div className={styles.gallery}>
            <Link className={styles.primaryLink} href="/">
              Open the live Start screen ↗
            </Link>
            <p>
              Run this same board in Vite with <code>/?example=start</code>.
              Supply your own artwork when adapting it.
            </p>
          </div>
        )}
        <ExampleSource example={example} />
      </main>
      <SiteFooter />
    </div>
  );
}
