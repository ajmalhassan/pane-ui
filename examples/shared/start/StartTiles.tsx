import type { EditableTileFace, TileSpan } from "@pane-ui/react";
import { FlipArtwork } from "@pane-ui/react";
import type { ExampleId } from "../catalog";
import { Glyph } from "./Glyph";
import { ExampleArt } from "./ExampleArt";
import type { StartTile } from "./startLayout";
import { PeopleArtwork } from "./StartArtwork";
import s from "./start.module.css";

export const sizeName = (span: TileSpan) =>
  span.columns === 1 ? "small" : span.columns === 2 ? "square" : "wide";

// Keep the launcher independent of the example bundles.
const symbols = {
  airwaves: ["#15566a", "M4 24h4m5-8v16m7-25v34m8-29v24m8-19v14m5-7h3"],
  beats: [
    "#8d2960",
    "M5 10h8v8H5zM20 10h8v8h-8zM35 10h8v8h-8zM5 30h8v8H5zm15 0h8v8h-8zm15 0h8v8h-8z",
  ],
  festival: ["#993733", "M4 16h40v24H4zM4 16 2 9l38-7 2 7zM19 23l12 6-12 6Z"],
  station: [
    "#0b5872",
    "M10 6h28v30H10zM10 23h28M24 6v17M16 28v3m16-3v3M16 36l-6 7m22-7 6 7",
  ],
  pack: ["#486226", "M6 14h36v25H6zM17 14V8h14v6m-18 0v25m22-25v25"],
  focus: ["#523d91", "M24 12a15 15 0 1 1-.01 0M19 5h10m-5 0v7m0 4v12l8 4"],
  settings: [
    "#216975",
    "M5 12h14m6 0h18M5 24h24m6 0h8M5 36h7m6 0h25M19 7h6v10h-6zm10 12h6v10h-6zm-17 12h6v10h-6z",
  ],
  inbox: ["#1263a2", "M4 9h40v30H4zM4 10l20 16 20-16"],
} as const;

function exampleFace(id: Exclude<ExampleId, "start">): EditableTileFace {
  if (id in symbols) {
    const [background, path] = symbols[id as keyof typeof symbols];
    return {
      style: { background },
      treatment: "glyph",
      children: (
        <svg
          viewBox="0 0 48 48"
          aria-hidden="true"
          stroke="currentColor"
          strokeWidth="2.6"
          fill="none"
        >
          <path d={path} />
        </svg>
      ),
    };
  }
  return {
    treatment: "poster",
    className: s.coverTile,
    artwork: <ExampleArt id={id as Parameters<typeof ExampleArt>[0]["id"]} />,
  };
}

export function startFace(tile: StartTile, span: TileSpan): EditableTileFace {
  const { id, icon, example } = tile;
  const tiny = span.columns === 1;
  const full = span.columns === 4;
  if (example && example !== "start")
    return { ...exampleFace(example), iconOnly: tiny };
  if (icon)
    return {
      iconOnly: tiny,
      className: s.shortcut,
      title: tile.label,
      treatment: tiny ? undefined : "glyph",
      children: <Glyph name={icon} size={36} />,
    };
  const base = {
    className: s[id],
    bodyClassName: s.tileBody,
    labelClassName: s.tileLabel,
    iconOnly: tiny,
  };
  switch (id) {
    case "people":
      return { ...base, artwork: <PeopleArtwork /> };
    case "photos":
      return {
        ...base,
        artwork: (
          <FlipArtwork
            front={<span className={s.football} />}
            back={<span className={s.weddingTile} />}
            delay={2}
            motion="phone"
            duration={17}
          />
        ),
      };
    case "music":
      return {
        ...base,
        children: (
          <>
            <span className={s.musicArt} />
            {full && (
              <>
                <span className={s.track}>
                  <strong>Everything at Once</strong>
                  <span>Lenka</span>
                </span>
                <svg
                  viewBox="0 0 36 36"
                  className={s.playIcon}
                  aria-hidden="true"
                >
                  <circle
                    cx="18"
                    cy="18"
                    r="16.5"
                    fill="none"
                    stroke="white"
                    strokeWidth="2"
                  />
                  <path d="M14 10v16l12-8Z" fill="white" />
                </svg>
              </>
            )}
          </>
        ),
      };
    case "docs":
      return {
        ...base,
        treatment: full ? undefined : "glyph",
        children: (
          <>
            <Glyph name="book" />
            {full && <strong className={s.word}>Get started</strong>}
          </>
        ),
      };
    case "components":
    case "examples":
      return { ...base, treatment: "glyph", children: <Glyph name={id} /> };
    case "phone":
      return {
        ...base,
        children: (
          <>
            {full && (
              <span className={s.phoneText}>
                Lumia 520<small>Nokia · 2013</small>
              </span>
            )}
            <Lumia />
          </>
        ),
      };
    default:
      return base;
  }
}

function Lumia() {
  return (
    <svg aria-hidden="true" viewBox="0 0 138 186" className={s.lumia}>
      <g transform="rotate(16 81 96)">
        <rect x="55" y="20" width="77" height="146" rx="7" fill="#027ba7" />
        <rect x="57" y="20" width="71" height="145" rx="6" fill="#0ec3ef" />
        <path d="M61 21h62l4 4H58Z" fill="#7cf5ff" />
        <circle cx="92" cy="54" r="6" fill="#142432" />
        <circle cx="92" cy="54" r="3" fill="#040c19" stroke="#424a55" />
        <circle cx="93" cy="53" r=".9" fill="#739bd2" />
        <text
          x="92"
          y="105"
          fill="#034c68"
          fontFamily="Arial"
          fontSize="5.5"
          fontWeight="bold"
          transform="rotate(-90 92 105)"
        >
          NOKIA
        </text>
        <rect x="111" y="144" width="2.5" height="6" rx="1" fill="#03131a" />
      </g>
      <g transform="rotate(-10 49 87)">
        <rect
          x="7"
          y="7"
          width="83"
          height="158"
          rx="6"
          fill="#0005"
          transform="translate(3 3)"
        />
        <rect
          x="6"
          y="6"
          width="83"
          height="158"
          rx="5"
          fill="#0a0c10"
          stroke="#00d3ff"
          strokeWidth="2"
        />
        <path d="M8 9h51L30 160H8Z" fill="white" opacity=".07" />
        <text
          x="47"
          y="17"
          fill="#ddd"
          textAnchor="middle"
          fontFamily="Arial"
          fontSize="5"
          fontWeight="bold"
        >
          NOKIA
        </text>
        <path d="M43 9h10" stroke="black" strokeWidth="2" />
        <path d="M13 23h69v115H13z" fill="#030508" />
        <path
          d="M14 26h32v32H14zM48 26h16v15H48zM66 26h15v15H66zM48 43h33v15H48zM48 60h33v32H48zM14 94h32v32H14zM48 111h16v15H48zM14 128h67v8H14z"
          fill="#0099dc"
        />
        <path d="M14 60h32v32H14z" fill="#e76826" />
        <path d="M48 94h16v15H48z" fill="#80ba25" />
        <path d="M66 94h15v15H66z" fill="#a74283" />
        <path d="M66 111h15v15H66z" fill="#e13929" />
        <g fill="none" stroke="white" strokeWidth="1.6">
          <path d="M22 36h16v11H22zM22 36l8 6 8-6M53 31h6v5h-4l-2 2zM70 31l6 6M57 71h15v11H57zm1 10 5-6 4 4 2-2 3 4M22 81q8-7 16 0v4H22Z" />
          <circle cx="30" cy="72" r="4" />
          <circle cx="30" cy="109" r="7" />
          <path d="m28 106 5 3-5 3zM69 101h8m-4-4v8m-20 17 5-6" />
        </g>
        <path
          fill="white"
          d="M26 149h-6l2-2h-1l-3 2.5 3 2.5h1l-2-2h6zm24-3-6 1v5l6 1zm19 4a2 2 0 1 1 0 .2l-2 2-1-1z"
        />
      </g>
    </svg>
  );
}
