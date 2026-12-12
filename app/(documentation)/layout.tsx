import { siteMetadata } from "@/lib/seo";
import Link from "next/link";
import { Mark } from "@/components/site/Mark";
import type { Metadata } from "next";
import { Footer, Layout, Navbar } from "nextra-theme-docs";
import { Head } from "nextra/components";
import { getPageMap } from "nextra/page-map";
import "nextra-theme-docs/style-prefixed.css";
import "@pane-ui/react/styles.css";
import "@pane-ui/react/tiles.css";
import "./docs.css";

export const metadata: Metadata = {
  ...siteMetadata,
  title: {
    default: "Documentation — Pane UI",
    template: "%s — Pane UI",
  },
  description:
    "Learn to build with Pane UI. Live component examples, API references, native accessibility and purposeful motion.",
};
export default async function DocumentationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <Head color={{ hue: 205, saturation: 100 }} />
      <body>
        <Layout
          pageMap={await getPageMap("/docs")}
          navbar={
            <Navbar
              logo={
                <span className="docs-wordmark">
                  <Mark /> <span>Pane UI</span>
                </span>
              }
              logoLink="/"
            >
              <Link href="/examples" className="docs-toplink">
                Examples
              </Link>
              <Link href="/phone" className="docs-toplink">
                The phone ↗
              </Link>
              <a
                href="https://github.com/ajmalhassan/pane-ui/issues/new/choose"
                className="docs-toplink"
              >
                Report an issue
              </a>
            </Navbar>
          }
          footer={
            <Footer>
              <div className="docs-footer-content">
                <span>Pane UI · An independent React component library.</span>
                <a href="https://github.com/ajmalhassan/pane-ui/issues/new/choose">
                  Report an issue
                </a>
              </div>
            </Footer>
          }
          copyPageButton={false}
          editLink={null}
          feedback={{ content: null }}
          nextThemes={{ defaultTheme: "dark", storageKey: "wp-docs-theme" }}
          sidebar={{ defaultMenuCollapseLevel: 1 }}
        >
          {children}
        </Layout>
      </body>
    </html>
  );
}
