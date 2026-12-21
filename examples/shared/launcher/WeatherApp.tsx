import { useLayoutEffect, useRef } from "react";
import {
  Button,
  PhonePivot,
  PhoneCommandBar,
  PhoneScreen,
} from "@pane-ui/react/phone";
import { Glyph } from "@pane-ui/react/icons";
import {
  landscape,
  useWeather,
  weatherSnapshot,
  type WeatherProps,
} from "./weather";
import s from "./weather.module.css";

function Sky({ sky }: { sky: Parameters<typeof landscape>[0] }) {
  return (
    <svg
      aria-hidden="true"
      className={s.sky}
      viewBox="0 0 360 210"
      preserveAspectRatio="none"
    >
      {landscape(sky).map((layer, i) => (
        <path key={i} {...layer} />
      ))}
    </svg>
  );
}

export function WeatherTile({
  rows,
  tomorrow,
}: {
  rows: WeatherProps["rows"];
  tomorrow?: boolean;
}) {
  const { city, temperature, forecast } = weatherSnapshot(rows);
  const day = forecast[tomorrow ? 1 : 0];
  return (
    <span className={s.tile} aria-hidden="true">
      <Sky sky={day.sky} />
      <span>{tomorrow ? "Tomorrow" : city.name}</span>
      <strong>{tomorrow ? day.high : temperature}°</strong>
      <span>{tomorrow ? day.condition : "Sample"}</span>
    </span>
  );
}

export function Weather(props: WeatherProps) {
  const w = useWeather(props);
  const scroll = useRef<HTMLDivElement>(null);
  const status = useRef<HTMLDivElement>(null);
  const focusTab = useRef(false);
  useLayoutEffect(() => {
    if (!focusTab.current) return;
    focusTab.current = false;
    scroll.current
      ?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
      ?.focus({ preventScroll: true });
  }, [w.section]);

  const top = () => scroll.current?.scrollTo(0, 0);
  const choose = (id: string) => {
    w.select(id);
    top();
  };
  function open(item: typeof w.city) {
    focusTab.current = true;
    w.open(item);
    top();
  }
  function refresh() {
    // The command becomes disabled and Retry disappears while loading.
    status.current?.focus({ preventScroll: true });
    w.refresh();
  }
  const places = w.section === "places";
  return (
    <PhoneScreen
      scrollRef={scroll}
      bottom={
        <>
          {!places && (
            <div className={s.status}>
              <div role="status" ref={status} tabIndex={-1}>
                {w.status}
              </div>
              {w.failed && <Button onClick={refresh}>Retry</Button>}
            </div>
          )}
          <PhoneCommandBar
            commands={[
              {
                label: "places",
                icon: <Glyph name="list" />,
                onPress: () => choose("places"),
              },
              {
                label: "refresh",
                icon: <Glyph name="arrow-clockwise" />,
                onPress: refresh,
                disabled: places || w.busy || w.failed,
              },
            ]}
          />
        </>
      }
    >
      <PhonePivot
        title={"weather · " + w.city.name}
        value={w.section}
        onValueChange={choose}
        items={[
          {
            id: "now",
            label: "now",
            children: (
              <>
                <div className={s.report}>
                  <Sky sky={w.today.sky} />
                  <span>{w.city.name}</span>
                  <strong>{w.temperature}°</strong>
                  <span>{w.today.condition}</span>
                </div>
                <dl className={s.metrics}>
                  {w.details.map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              </>
            ),
          },
          {
            id: "forecast",
            label: "forecast",
            children: (
              <>
                <div className={s.caption}>5 days · high / low °C</div>
                {w.forecast.map((day) => (
                  <div className={s.day} key={day.label}>
                    <span className={s.thumb}>
                      <Sky sky={day.sky} />
                    </span>
                    <span>
                      {day.label}
                      <small>{day.condition}</small>
                    </span>
                    <span>
                      {day.high}° <span className={s.low}>{day.low}°</span>
                    </span>
                  </div>
                ))}
              </>
            ),
          },
          {
            id: "places",
            label: "places",
            children: (
              <>
                <div className={s.caption}>Saved places · sample data</div>
                {w.saved.map((item, index) => (
                  <div className={s.place} key={item.id}>
                    <button
                      type="button"
                      data-city={item.id}
                      aria-label={"View " + item.name}
                      aria-current={w.city === item}
                      onClick={() => open(item)}
                    >
                      <span className={s.thumb}>
                        <Sky sky={item.days[0][0]} />
                      </span>
                      {item.name}
                    </button>
                    {w.saved.length > 1 && (
                      <button
                        type="button"
                        aria-label={"Remove " + item.name}
                        onClick={() => {
                          const next = w.saved[index + 1] ?? w.saved[index - 1];
                          scroll.current
                            ?.querySelector<HTMLButtonElement>(
                              `[data-city="${next.id}"]`,
                            )
                            ?.focus();
                          w.remove(item);
                        }}
                      >
                        <Glyph name="trash" />
                      </button>
                    )}
                  </div>
                ))}
                {!!w.available.length && (
                  <div className={s.caption}>Add a place</div>
                )}
                {w.available.map((item) => (
                  <div key={item.id} className={s.place}>
                    <button
                      type="button"
                      aria-label={"Add " + item.name}
                      onClick={() => open(item)}
                    >
                      <Glyph name="plus" />
                      {item.name}
                    </button>
                  </div>
                ))}
              </>
            ),
          },
        ]}
      />
    </PhoneScreen>
  );
}
