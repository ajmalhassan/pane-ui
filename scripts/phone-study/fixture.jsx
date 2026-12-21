import { createRoot } from "react-dom/client";
import { StartScreen } from "mw/start/StartScreen.tsx";
import { themeVariables } from "metroweb";
import { DEFAULT_LAYOUT, APP_BY_ID } from "mw/start/apps.ts";
import { Tile } from "mw/start/Tile.tsx";
import { TileSequence, startWave } from "@pane-ui/react";
import { useRef, useState } from "react";
const handle = { current: null };
const items = DEFAULT_LAYOUT.map(({ app, size }) => ({
  id: app,
  size,
  content: (
    <Tile app={APP_BY_ID.get(app)} size={size} active onLaunch={() => {}} />
  ),
}));

import {
  MessagingApp,
  ConversationsPage,
} from "mw/apps/messaging/MessagingApp.tsx";
import { PageStack } from "metroweb";
import { PhonePage } from "@pane-ui/react/phone";
function Reference() {
  const [open, go] = useState(false);
  window.launch = () =>
    handle.current
      .featherOut(document.querySelectorAll(".start-pane .tile-grid .tile")[2])
      .then(() => go(true));
  return (
    <>
      <StartScreen active={!open} handle={handle} onLaunch={() => {}} />
      {open && <MessagingApp onExit={() => {}} />}
    </>
  );
}
function Pane() {
  const viewport = useRef(null);
  const [show, set] = useState(true);
  const [open, go] = useState(false);
  window.run = () => {
    window.launch();
    set(false);
  };
  function annotate(node) {
    node
      ?.querySelectorAll("[data-feather]")
      .forEach(
        (el) =>
          (el.dataset.phonePart = el.classList.contains("pivot-title")
            ? "title"
            : "row"),
      );
  }
  return (
    <>
      <div ref={viewport} className="start">
        <div className="start-panorama">
          <div className="start-pane">
            <TileSequence
              viewportRef={viewport}
              className="tile-grid"
              show={show}
              mode={startWave}
              onExited={() => go(true)}
              items={items}
              retainSpace
              selectedId="messaging"
            />
          </div>
        </div>
      </div>
      {open && (
        <PageStack
          enter={false}
          initialRoute="main"
          render={() => (
            <PhonePage show appear style={{ height: "100%" }}>
              <div style={{ height: "100%" }} ref={annotate}>
                <ConversationsPage />
              </div>
            </PhonePage>
          )}
        />
      )}
    </>
  );
}
function Phone({ children }) {
  return (
    <div
      className="screen"
      data-theme="dark"
      style={{
        ...themeVariables("dark", 5),
        position: "relative",
        width: 480,
        height: 800,
        "--tray-height": "32px",
        "--nav-height": "0px",
      }}
    >
      <div className="system-tray">
        <span>▂▃▅</span>
        <span>9:41</span>
      </div>
      {children}
    </div>
  );
}
createRoot(document.getElementById("root")).render(
  <>
    <Phone>
      <Reference />
    </Phone>
    <Phone>
      <Pane />
    </Phone>
  </>,
);
