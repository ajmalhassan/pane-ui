import { useLayoutEffect, useState, useRef } from "react";
import {
  PhoneScreen,
  PhonePage,
  usePhoneView,
  usePhoneModal,
  PhoneCommandBar,
  PhonePart,
  PhoneChange,
  type PhoneNavigation,
} from "@pane-ui/react/phone";
import { Glyph } from "@pane-ui/react/icons";
import {
  calendarPeriod,
  views,
  type CalendarView,
  weekdays,
  type LocalRecord,
} from "./model";
import s from "./launcher.module.css";

export function Calendar({
  day,
  select,
  rows,
  nav,
}: {
  day: Date;
  select: (date: Date) => void;
  rows: LocalRecord[];
  nav: PhoneNavigation;
}) {
  const [view, setView, turn] = usePhoneView<CalendarView>("month");
  const [menu, toggle] = useState(false);
  usePhoneModal(menu, () => toggle(false));
  const month = calendarPeriod(day, rows, view);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const scroll = useRef<HTMLDivElement>(null);
  function choose(date: Date) {
    select(date);
    if (scroll.current) scroll.current.scrollTop = 0;
  }
  const move = (offset: number) => choose(month.shift(offset));
  const hour = month.events.length
    ? new Date(month.events[0].when).getHours()
    : 8;
  useLayoutEffect(() => {
    const pane = scroll.current;
    if (pane)
      pane.scrollTop =
        view === "day"
          ? (pane.querySelector<HTMLElement>("[data-hour]")?.offsetHeight ??
              0) * hour
          : 0;
  }, [hour, day, view]);
  function switchView(next: CalendarView) {
    toggle(false);
    setView(next);
  }
  return (
    <PhonePage {...turn} style={{ position: "absolute", inset: 0 }}>
      <PhoneScreen
        className={s.screen}
        scrollRef={scroll}
        header={
          <>
            <PhonePart part="title" className={s.context}>
              {month.context}
            </PhonePart>
            <PhonePart part="heading" className={s.month}>
              <PhoneChange
                effect="period"
                key={view}
                value={month.period}
                className={s.period}
              >
                <h2 aria-live="polite">{month.title}</h2>
                <span>{month.next}</span>
              </PhoneChange>
              <button aria-label={"Previous " + view} onClick={() => move(-1)}>
                <Glyph name="arrow-left" />
              </button>
              <button aria-label={"Next " + view} onClick={() => move(1)}>
                <Glyph name="arrow-right" />
              </button>
            </PhonePart>
          </>
        }
        bottom={
          <>
            {menu && (
              <PhoneChange
                appear
                value="views"
                effect="menu"
                className={s.viewMenu}
              >
                {views.map((v) => (
                  <button
                    key={v}
                    aria-pressed={view === v}
                    onClick={() => switchView(v)}
                  >
                    {v}
                  </button>
                ))}
              </PhoneChange>
            )}
            <PhoneCommandBar
              commands={[
                {
                  label: "today",
                  icon: <Glyph name="calendar-check" />,
                  onPress: () => choose(new Date()),
                },
                {
                  label: "new event",
                  icon: <Glyph name="plus" />,
                  onPress: () => nav.navigate("edit:calendar"),
                },
                {
                  label: "Change view",
                  icon: <Glyph name="calendar-dots" />,
                  onPress: () => toggle(!menu),
                },
              ]}
            />
          </>
        }
      >
        <PhonePart part="content">
          <PhoneChange
            effect="period"
            key={view}
            value={month.period}
            className={
              view === "month"
                ? s.monthGrid
                : view === "week"
                  ? s.weekGrid
                  : s.hours
            }
            onTouchStart={(e) => {
              const t = e.touches[0];
              touch.current =
                e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
            }}
            onTouchCancel={() => {
              touch.current = null;
            }}
            onTouchEnd={(e) => {
              const start = touch.current;
              touch.current = null;
              if (!start) return;
              const dx = e.changedTouches[0].clientX - start.x;
              if (
                Math.abs(dx) > 48 &&
                Math.abs(dx) >
                  Math.abs(e.changedTouches[0].clientY - start.y) * 1.5
              )
                move(dx < 0 ? 1 : -1);
            }}
          >
            {view === "day" ? (
              month.hours.map(({ label, hour, events }) => (
                <div data-hour={hour} key={hour}>
                  <time>{label}</time>
                  <div>
                    {events.map((event) => (
                      <button
                        key={event.id}
                        onClick={() => nav.navigate("edit:" + event.id)}
                      >
                        {event.title}
                      </button>
                    ))}
                  </div>
                </div>
              ))
            ) : view === "week" ? (
              <>
                {month.week.map((cell, i) => (
                  <button
                    key={cell.key}
                    aria-label={cell.label}
                    aria-current={cell.today ? "date" : undefined}
                    onClick={() => {
                      choose(cell.date);
                      switchView("day");
                    }}
                  >
                    {weekdays[i]} {cell.date.getDate()}
                    {cell.count > 0 && (
                      <small>
                        {cell.count === 1 ? "1 event" : cell.count + " events"}
                      </small>
                    )}
                  </button>
                ))}
                <button
                  aria-label="Show month"
                  onClick={() => switchView("month")}
                >
                  {month.month}
                  <span>
                    {month.cells.map((cell) => (
                      <i key={cell.key} data-selected={cell.selected}>
                        {cell.date.getDate()}
                      </i>
                    ))}
                  </span>
                </button>
              </>
            ) : (
              <>
                {weekdays.map((d) => (
                  <span key={d}>{d}</span>
                ))}
                {month.cells.map((cell) => (
                  <button
                    key={cell.key}
                    aria-label={cell.label}
                    aria-current={cell.today ? "date" : undefined}
                    aria-pressed={cell.selected}
                    data-outside={cell.outside || undefined}
                    onClick={() => choose(cell.date)}
                  >
                    {cell.date.getDate()}
                    {cell.count > 0 && <i />}
                  </button>
                ))}
              </>
            )}
          </PhoneChange>
        </PhonePart>
        {view === "month" && (
          <>
            <PhonePart>
              <h3 className={s.selectedDay}>{month.heading}</h3>
            </PhonePart>
            {month.events.length === 0 ? (
              <p data-phone-part="row" className={s.empty}>
                No events
              </p>
            ) : (
              month.events.map((event) => (
                <PhonePart key={event.id} itemId={event.id}>
                  <button
                    className={s.appointment}
                    onClick={() =>
                      nav.navigate("edit:" + event.id, { selectedId: event.id })
                    }
                  >
                    <time>
                      {new Date(event.when).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </time>
                    <span>
                      {event.title}
                      {event.text && <small>{event.text}</small>}
                    </span>
                  </button>
                </PhonePart>
              ))
            )}
          </>
        )}
      </PhoneScreen>
    </PhonePage>
  );
}
