import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Theme } from "@pane-ui/react";
import "@pane-ui/react/styles.css";
import "@pane-ui/react/tiles.css";
import { catalog, exampleIds, isExample } from "../../shared/catalog";
import { StartExample } from "../../shared/start/StartExample";
import { Demo } from "../../shared/Demo";
import styles from "./Starter.module.css";

function App() {
  const query = new URLSearchParams(location.search).get("example") ?? "";
  const example = isExample(query) ? query : "beats";
  if (example === "start")
    return (
      <StartExample
        home="/?example=start"
        examples="/"
        exampleHref={(id) => "/?example=" + id}
        site="https://pane.ajmalhassan.com"
      />
    );

  return (
    <Theme mode="dark" className={styles.shell}>
      <main className={styles.main}>
        <header className={styles.header}>
          <p>PANE UI</p>
          <h1>playable examples.</h1>
        </header>
        <nav aria-label="Choose an example" className={styles.navigation}>
          {exampleIds.map((id) => (
            <a
              key={id}
              href={"?example=" + id}
              aria-current={example === id ? "page" : undefined}
            >
              {catalog[id].name}
            </a>
          ))}
        </nav>
        <Demo id={example} />
        <footer className={styles.footer}>
          React 19 + Vite · Local package · Demo data stays on this device
        </footer>
      </main>
    </Theme>
  );
}
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
