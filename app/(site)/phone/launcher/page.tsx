import Link from "next/link";
import "@pane-ui/react/phone.css";
import "@pane-ui/react/launcher.css";
import { LauncherDemo } from "@/examples/shared/launcher/LauncherDemo";
export const metadata = { title: "Launcher" };
export default function LauncherPage() {
  return (
    <LauncherDemo>
      <Link href="/phone/sdk">SDK playground</Link>
      <Link href="/docs/phone">Guide</Link>
    </LauncherDemo>
  );
}
