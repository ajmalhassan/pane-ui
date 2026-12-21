import Link from "next/link";
import "@pane-ui/react/phone.css";
import { PhoneStudio } from "@/examples/shared/phone/PhoneStudio";
export const metadata = { title: "Phone SDK playground" };
export default function PhoneSdkPage() {
  return (
    <PhoneStudio>
      <Link href="/phone/launcher">Launcher</Link> &nbsp; / &nbsp;{" "}
      <Link href="/phone">Lumia demo</Link> &nbsp; / &nbsp;{" "}
      <Link href="/docs/phone">SDK guide</Link>
    </PhoneStudio>
  );
}
