import { useEffect, useState } from "react";
import { Popover, type ThemeProps } from "@pane-ui/react";
import s from "./start.module.css";

const colors = {
  blue: "#00a4ef",
  violet: "#9260eb",
  magenta: "#e43b91",
  orange: "#f17b34",
  green: "#00ae7b",
} satisfies Record<NonNullable<ThemeProps["accent"]>, string>;
type Accent = keyof typeof colors;
const key = "pane-ui-start-accent";

export function useStartAccent() {
  const [accent, setAccent] = useState<Accent>("blue");
  useEffect(() => {
    function restore() {
      try {
        const saved = localStorage.getItem(key);
        setAccent(
          saved && Object.hasOwn(colors, saved) ? (saved as Accent) : "blue",
        );
      } catch {
        // The palette also works for a single visit.
      }
    }
    restore();
    window.addEventListener("storage", restore);
    window.addEventListener("pageshow", restore);
    return () => {
      window.removeEventListener("storage", restore);
      window.removeEventListener("pageshow", restore);
    };
  }, []);
  function choose(next: Accent) {
    setAccent(next);
    try {
      localStorage.setItem(key, next);
    } catch {
      // Keep the local selection when storage is unavailable.
    }
  }
  return { accent, choose };
}

export function Palette({ accent, choose }: ReturnType<typeof useStartAccent>) {
  return (
    <Popover
      label="Color"
      title="Start color"
      placement="top-start"
      triggerProps={{ className: s.palette, variant: "subtle" }}
    >
      {({ close }) => (
        <div className={s.swatches}>
          {(Object.keys(colors) as Accent[]).map((color) => (
            <button
              key={color}
              type="button"
              aria-label={color}
              aria-pressed={accent === color}
              style={{ backgroundColor: colors[color] }}
              onClick={() => {
                choose(color);
                close();
              }}
            >
              {accent === color && <CommandIcon path="M4 12l5 5L20 6" />}
            </button>
          ))}
        </div>
      )}
    </Popover>
  );
}

export function Clock() {
  const [time, setTime] = useState<Date>();
  useEffect(() => {
    let timer: number;
    function tick() {
      clearTimeout(timer);
      if (document.hidden) return;
      const now = new Date();
      setTime(now);
      timer = window.setTimeout(tick, 60000 - (now.getTime() % 60000));
    }
    tick();
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  return (
    <time dateTime={time?.toISOString()} className={s.clock}>
      {time && (
        <>
          <span>
            {time.toLocaleTimeString("en-GB", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
          <span>
            {time.toLocaleDateString("en-GB", { weekday: "long" })}
            <br />
            {time.toLocaleDateString("en-GB", {
              day: "numeric",
              month: "long",
            })}
          </span>
        </>
      )}
    </time>
  );
}

export function CommandIcon({ path }: { path: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="24"
      height="24"
      stroke="currentColor"
      strokeWidth="1.8"
      fill="none"
    >
      <path d={path} />
    </svg>
  );
}

// The lines follow one continuous curve across the screen, independent of the tile grid.
export function Wallpaper() {
  return (
    <svg
      aria-hidden="true"
      className={s.wallpaper}
      viewBox="0 0 1600 920"
      preserveAspectRatio="none"
      fill="none"
    >
      {Array.from({ length: 38 }, (_, i) => (
        <path
          key={i}
          d={`M-50 ${320 + i * 5} C440 ${990 - i * 8} 1030 ${1040 - i * 12} 1680 ${40 + i * 6}`}
          stroke="currentColor"
          strokeWidth=".85"
          opacity={0.16 - i * 0.003}
        />
      ))}
      <path
        d="M-30 300 C420 966 1090 998 1640 47 L1640 368 C900 879 362 899 -30 300"
        fill="currentColor"
        opacity=".045"
      />
      <path
        d="M-100 531 Q760 1055 1720 48 Q793 994 -100 531"
        fill="currentColor"
        opacity=".11"
      />
    </svg>
  );
}
