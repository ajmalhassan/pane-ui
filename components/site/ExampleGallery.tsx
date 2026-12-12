"use client";
import { useState } from "react";
import Link from "next/link";
import { catalog, exampleIds, type ExampleId } from "@/examples/shared/catalog";
import { Scene } from "@/examples/shared/airwaves/Scene";
import { Poster } from "@/examples/shared/festival/Poster";
import { Coast } from "@/examples/shared/StationExample";
import { Landscape } from "@/examples/shared/PackExample";
import { ExampleArt } from "@/examples/shared/start/ExampleArt";
import styles from "./site.module.css";

const category: Record<ExampleId, string> = {
  shop: "Commerce",
  projects: "Productivity",
  dashboard: "Dashboards",
  home: "Dashboards",
  analytics: "Dashboards",
  airwaves: "Music",
  festival: "Productivity",
  station: "Productivity",
  departures: "Dashboards",
  portfolio: "Publishing",
  blog: "Publishing",
  beats: "Music",
  music: "Music",
  start: "Productivity",
  pack: "Productivity",
  focus: "Productivity",
  inbox: "Productivity",
  settings: "Productivity",
};
const filters = [
  "All",
  "Dashboards",
  "Productivity",
  "Publishing",
  "Commerce",
  "Music",
];

export function ExampleGallery() {
  const [filter, setFilter] = useState("All");
  const visible = exampleIds.filter(
    (id) => filter === "All" || category[id] === filter,
  );
  return (
    <>
      <div
        className={styles.exampleFilters}
        role="group"
        aria-label="Filter examples"
      >
        {filters.map((option) => (
          <button
            type="button"
            key={option}
            aria-pressed={filter === option}
            onClick={() => setFilter(option)}
          >
            {option}
          </button>
        ))}
        <span role="status">
          {visible.length} {visible.length === 1 ? "example" : "examples"}
        </span>
      </div>
      <div className={styles.exampleCards}>
        {visible.map((id) => (
          <Link key={id} href={"/examples/" + id}>
            <div aria-hidden="true">
              <Preview id={id} />
            </div>
            <span className={styles.eyebrow}>{catalog[id].name}</span>
            <h2>{catalog[id].title}</h2>
            <p>{catalog[id].description}</p>
            <span className={styles.cardArrow} aria-hidden="true">
              ↗
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}
function Preview({ id }: { id: ExampleId }) {
  switch (id) {
    default:
      return (
        <div className={styles.artPreview}>
          <ExampleArt id={id} />
        </div>
      );
    case "airwaves":
      return (
        <div className={styles.artPreview}>
          <Scene station="coast" />
        </div>
      );
    case "festival":
      return (
        <div className={styles.artPreview}>
          <Poster index={0} />
        </div>
      );
    case "station":
      return (
        <div className={styles.artPreview}>
          <Coast />
        </div>
      );
    case "settings":
      return (
        <div className={styles.settingPreview} aria-hidden="true">
          <span>make it yours.</span>
          <i />
          <b />
          <i />
          <b />
          <em>save changes</em>
        </div>
      );
    case "inbox":
      return (
        <div className={styles.inboxPreview} aria-hidden="true">
          <span>your people.</span>
          {["Maya Chen", "Alex Rivera", "Studio notes"].map((n) => (
            <div key={n}>
              <i>{n[0]}</i>
              <b>
                {n}
                <small>A small moment worth sharing.</small>
              </b>
            </div>
          ))}
        </div>
      );
    case "beats":
      return (
        <div className={styles.beatPreview}>
          <div>
            {["10001000", "00100010", "01010101", "10010100"].map((row, r) => (
              <div key={r}>
                {[...row].map((on, i) => (
                  <i key={i} data-on={on} />
                ))}
              </div>
            ))}
          </div>
        </div>
      );
    case "pack":
      return (
        <div className={styles.packPreview}>
          {["hills", "sea", "city"].map((id) => (
            <Landscape key={id} trip={id} />
          ))}
        </div>
      );
    case "focus":
      return (
        <div className={styles.focusPreview}>
          <span>DEEP WORK</span>
          <strong>24:58</strong>
          <i />
        </div>
      );
    case "start":
      return (
        <div className={styles.startPreview}>
          <div>
            <span>people</span>
            <span>photos</span>
            <span>music</span>
            <span>docs</span>
          </div>
        </div>
      );
  }
}
