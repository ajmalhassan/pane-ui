import { StartDesktop } from "@/components/start/StartDesktop";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata(
  "/",
  "Pane UI — Windows Phone components for React and React Native",
  "Explore live tiles, swipeable sections and Windows Phone transitions in Pane UI. Customize the tile board, try the launcher and build with React or React Native.",
);
export default function Home() {
  return <StartDesktop />;
}
