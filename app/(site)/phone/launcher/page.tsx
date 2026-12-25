import Link from "next/link";
import "@pane-ui/react/phone.css";
import "@pane-ui/react/launcher.css";
import { LauncherDemo } from "@/examples/shared/launcher/LauncherDemo";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "/phone/launcher",
  "Try the Windows Phone launcher — Pane UI",
  "Open People, swipe between sections and rearrange live tiles. Try the launcher built with Pane UI and explore the React and React Native source.",
);
export default function LauncherPage() {
  return (
    <LauncherDemo>
      <Link href="/phone/sdk">SDK playground</Link>
      <Link href="/docs/phone">Guide</Link>
      <a
        href="https://github.com/ajmalhassan/pane-ui"
        aria-label="View source on GitHub"
      >
        GitHub <span aria-hidden="true">↗</span>
      </a>
    </LauncherDemo>
  );
}
