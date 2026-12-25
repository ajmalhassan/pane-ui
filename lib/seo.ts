import type { Metadata } from "next";

export const siteUrl = "https://pane.ajmalhassan.com";
export const siteDescription =
  "Build Windows Phone–inspired interfaces with live tiles, swipeable hubs and interruptible transitions for React and React Native.";
export function pageMetadata(
  path: string,
  title: string,
  description = siteDescription,
): Metadata {
  const url = new URL(path, siteUrl).href;
  const images = [
    {
      url: `${siteUrl}/opengraph-image`,
      width: 1200,
      height: 630,
      alt: "Pane UI — Windows Phone UI for React and React Native",
    },
  ];
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: "Pane UI",
      locale: "en_US",
      url,
      title,
      description,
      images,
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
export const siteMetadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "Pane UI",
  authors: [{ name: "Ajmal Hassan", url: "https://ajmalhassan.com" }],
  creator: "Ajmal Hassan",
};
