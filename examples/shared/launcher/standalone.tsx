import { createRoot } from "react-dom/client";
import "@pane-ui/react/styles.css";
import "@pane-ui/react/tiles.css";
import "@pane-ui/react/phone.css";
import "@pane-ui/react/launcher.css";
import { LauncherDemo } from "./LauncherDemo";
createRoot(document.getElementById("root")!).render(<LauncherDemo />);
