import "@pane-ui/react/styles.css";
import "@pane-ui/react/tiles.css";
import "./global.css";
import { Store } from "./store";

export const metadata = {
  title: {
    default: "Plum Market · Groceries delivered",
    template: "%s · Plum Market",
  },
  icons: { icon: "/plum.svg" },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Store>{children}</Store>
      </body>
    </html>
  );
}
