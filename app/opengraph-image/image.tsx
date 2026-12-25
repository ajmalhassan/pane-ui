import { ImageResponse } from "next/og";
import { glyphPaths, type GlyphName } from "@pane-ui/react/icons";

const size = { width: 1200, height: 630 };

function Tile({
  icon,
  label,
  color = "#0052db",
}: {
  icon: GlyphName;
  label?: string;
  color?: string;
}) {
  const side = label ? 214 : 102;
  const glyph = label ? 92 : 52;
  return (
    <div
      style={{
        display: "flex",
        width: side,
        height: side,
        background: color,
        color: "white",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <svg width={glyph} height={glyph} viewBox="0 0 256 256" fill="white">
        <path d={glyphPaths[icon]} />
      </svg>
      {label && (
        <span
          style={{ position: "absolute", bottom: 10, left: 14, fontSize: 22 }}
        >
          {label}
        </span>
      )}
    </div>
  );
}

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          background: "#080a0d",
          color: "white",
          padding: "0 68px",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            height: 448,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              fontSize: 34,
              letterSpacing: -1,
            }}
          >
            <svg width="32" height="40" viewBox="0 0 20 25" fill="#52b5ff">
              <path fillRule="evenodd" d="M0 0h20v17H6v8H0V0Zm6 6v5h8V6H6Z" />
            </svg>
            Pane UI
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                fontSize: 90,
                letterSpacing: -5,
                lineHeight: 1.03,
              }}
            >
              <span>Windows</span>
              <span>Phone UI</span>
            </div>
            <span
              style={{ fontSize: 39, color: "#65beff", letterSpacing: -1.6 }}
            >
              React &amp; React Native
            </span>
          </div>
          <span style={{ fontSize: 24, color: "#b5c3d4" }}>
            pane.ajmalhassan.com
          </span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", gap: 10 }}>
            <Tile icon="phone" label="phone" />
            <Tile icon="users" label="people" color="#007e77" />
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <Tile icon="chat" label="messaging" />
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <Tile icon="camera" color="#6e3bb6" />
              <Tile icon="headphones" />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <Tile icon="envelope-simple" />
              <Tile icon="gear" />
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
