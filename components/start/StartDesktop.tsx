"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import { TileLink } from "@pane-ui/react";
import { PhoneStart } from "@pane-ui/react/phone";
import {
  useMotionSpeed,
  type MotionSpeed,
} from "@/examples/shared/start/MotionSpeed";
import { useTileLinks } from "@/examples/shared/start/useTileLinks";
import "@pane-ui/react/phone.css";
import "@pane-ui/react/launcher.css";
import { Glyph } from "@/examples/shared/start/Glyph";
import { useRef, useState } from "react";
import { StartExample } from "@/examples/shared/start/StartExample";
import { CommandIcon } from "@/examples/shared/start/StartSurface";
import s from "./StartDesktop.module.css";

const LauncherDemo = dynamic(() =>
  import("@/examples/shared/launcher/LauncherDemo").then((m) => m.LauncherDemo),
);

function Introduction({ motion }: { motion: MotionSpeed }) {
  const viewportRef = useRef<HTMLElement>(null);
  const links = useTileLinks();
  return (
    <div className={s.hero}>
      <div className={s.copy}>
        <h1>
          Windows Phone UI
          <br />
          for <a href="#react">React</a>
        </h1>
        <p>
          An open-source library of live tiles, gestures and page transitions
          for the web. Build for iOS and Android with{" "}
          <a href="#react-native">React Native</a>.
        </p>
        <a className={s.tryLauncher} href="/phone/launcher">
          Try the launcher <CommandIcon path="M3 12h18m-8-8 8 8-8 8" />
        </a>
        <nav
          ref={viewportRef}
          className={s.destinations}
          aria-label="Explore Pane UI"
        >
          <PhoneStart
            className={s.tiles}
            show
            appear
            speed={motion.speed}
            viewportRef={viewportRef}
            {...links.exit}
            items={[
              {
                id: "setup",
                size: "wide",
                content: (
                  <TileLink
                    className={s.install}
                    size="wide"
                    label="Get started"
                    href="#setup"
                    onClick={(event) => links.follow(event, "setup")}
                  >
                    <Glyph name="book" />
                    <CommandIcon path="M3 12h18m-8-8 8 8-8 8" />
                  </TileLink>
                ),
              },
              {
                id: "components",
                content: (
                  <TileLink
                    className={s.library}
                    label="Components"
                    href="/library"
                    onClick={(event) => links.follow(event, "components")}
                  >
                    <Glyph name="components" />
                  </TileLink>
                ),
              },
              {
                id: "examples",
                content: (
                  <TileLink
                    className={s.examples}
                    label="Examples"
                    href="/examples"
                    onClick={(event) => links.follow(event, "examples")}
                  >
                    <Glyph name="examples" />
                  </TileLink>
                ),
              },
              {
                id: "board",
                size: "wide",
                content: (
                  <TileLink
                    className={s.play}
                    size="wide"
                    label="Tile playground"
                    href="#board"
                    onClick={(event) => links.follow(event, "board")}
                  >
                    <CommandIcon path="M3 12h18m-8-8 8 8-8 8" />
                  </TileLink>
                ),
              },
            ]}
          />
        </nav>
      </div>
      <LauncherDemo preview={motion} />
    </div>
  );
}

const guides = [
  {
    id: "react",
    starter: "web",
    name: "React",
    intro: "Install the web alpha in a React 19 project.",
    command: "npm i @pane-ui/react@alpha",
    href: "/docs/installation",
    link: "Web installation guide",
  },
  {
    id: "react-native",
    starter: "native",
    name: "React Native",
    intro: "Install the native alpha for Android and iOS.",
    command: "npm i @pane-ui/react-native@alpha",
    href: "https://github.com/ajmalhassan/pane-ui/tree/main/packages/react-native#try-it",
    link: "Native installation guide",
  },
];

function Setup({ guide }: { guide: (typeof guides)[number] }) {
  const [feedback, setFeedback] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(guide.command);
      setFeedback("Copied");
    } catch {
      setFeedback("Select the command to copy it.");
    }
  }
  return (
    <div>
      <h2 id={guide.id}>{guide.name}</h2>
      <p>{guide.intro}</p>
      <div className={s.snippet}>
        <code>{guide.command}</code>
        <button
          type="button"
          aria-label={"Copy " + guide.name + " setup"}
          title="Copy to clipboard"
          onClick={copy}
          onBlur={() => setFeedback("")}
        >
          <CommandIcon
            path={
              feedback === "Copied"
                ? "m4 12 5 5L20 6"
                : "M8 8h12v13H8ZM16 5V3H4v14h2"
            }
          />
        </button>
      </div>
      <div className={s.links}>
        <a href={guide.href}>
          {guide.link} <span aria-hidden="true">↗</span>
        </a>
        <a
          href={`https://github.com/ajmalhassan/pane-ui/tree/main/starters/${guide.starter}`}
        >
          {guide.name} starter <span aria-hidden="true">↗</span>
        </a>
        <span role="status">{feedback}</span>
      </div>
    </div>
  );
}

export function StartDesktop() {
  const motion = useMotionSpeed();
  return (
    <StartExample photo={Image} motion={motion}>
      <Introduction motion={motion} />
      <section id="setup" className={s.setup} aria-label="SDK setup">
        {guides.map((guide) => (
          <Setup key={guide.name} guide={guide} />
        ))}
      </section>
    </StartExample>
  );
}
