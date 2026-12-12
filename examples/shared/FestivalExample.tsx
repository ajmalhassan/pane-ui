"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  Theme,
  Stack,
  PageHeader,
  Text,
  Pivot,
  PivotList,
  PivotTrigger,
  PivotPanel,
  BoardLink,
  ContentTile,
  TileCollection,
  IconButton,
  Button,
  BackButton,
  EmptyState,
  MessageBanner,
  SectionHeader,
  ViewTransition,
  List,
  ListItem,
  Reflow,
} from "@pane-ui/react";
import styles from "./festival/festival.module.css";
import {
  programme,
  days,
  dates,
  when,
  clashes,
  type Film,
} from "./festival/programme";
import { Mark, Poster } from "./festival/Poster";

const tabs = [...days, "saved"];
const key = "pane-afterimage-2027";
function loadPlan(): string[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (Array.isArray(stored))
      return programme.filter((f) => stored.includes(f.id)).map((f) => f.id);
  } catch {
    /* An unreadable schedule starts empty. */
  }
  return [];
}

function route() {
  const [, tab, id] = location.hash.split("/");
  return {
    tab: tabs.includes(tab) ? tab : days[0],
    film: programme.find(
      (f) => f.id === id && (tab === "saved" || days[f.day] === tab),
    ),
  };
}

function Bookmark({ filled = false }: { filled?: boolean }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      aria-hidden="true"
    >
      <path
        d="M5 3H19V21L12 16 5 21Z"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    </svg>
  );
}

export function FestivalExample() {
  const [{ tab, film }, setRoute] = useState<ReturnType<typeof route>>({
    tab: days[0],
    film: undefined,
  });
  const [ids, setIds] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [volatile, setVolatile] = useState(false);
  const plan = programme.filter((f) => ids.includes(f.id));
  const pairs = plan.flatMap((a, i) =>
    clashes(a, plan.slice(i + 1)).map((b) => [a, b]),
  );
  const focusNext = useRef<string | null>(null);
  const source = useRef<{ id: string; scroll: number } | null>(null);
  const triggers = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    setIds(loadPlan());
    const sync = () => {
      if (!location.hash.startsWith("#festival/")) return;
      if (history.state?.festivalOrigin)
        source.current = history.state.festivalOrigin;
      setRoute(route());
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  useLayoutEffect(() => {
    if (!film) return;
    const back = document.getElementById("festival-back");
    back?.focus({ preventScroll: true });
    back?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [film]);

  function restore(view: string) {
    if (view !== "guide") return;
    const origin = source.current;
    source.current = null;
    const link = origin && document.getElementById(origin.id);
    const target = link ?? triggers.current[tab];
    if (
      !target ||
      (document.activeElement !== document.body &&
        document.activeElement !== target)
    )
      return;
    if (link && origin)
      window.scrollTo({ top: origin.scroll, behavior: "instant" });
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "nearest", behavior: "instant" });
  }

  useLayoutEffect(() => {
    if (focusNext.current) {
      const destination =
        triggers.current[focusNext.current] ??
        document.getElementById(focusNext.current);
      destination?.focus();
      focusNext.current = null;
    }
  });

  function choose(next: string) {
    history.replaceState(
      { ...history.state, festivalOrigin: null },
      "",
      "#festival/" + next,
    );
    setRoute(route());
  }
  function open(e: React.MouseEvent<HTMLAnchorElement>) {
    if (
      e.button ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      e.defaultPrevented
    )
      return;
    e.preventDefault();
    source.current = { id: e.currentTarget.id, scroll: window.scrollY };
    history.replaceState(
      { ...history.state, festivalOrigin: null },
      "",
      "#festival/" + tab,
    );
    history.pushState(
      { festivalOrigin: source.current },
      "",
      e.currentTarget.href,
    );
    setRoute(route());
  }
  function back() {
    if (history.state?.festivalOrigin) history.back();
    else {
      focusNext.current = tab;
      choose(tab);
    }
  }
  function update(next: Film[], message: string) {
    const nextIds = next.map((f) => f.id);
    setIds(nextIds);
    setNotice(message);
    try {
      localStorage.setItem(key, JSON.stringify(nextIds));
      setVolatile(false);
    } catch {
      setVolatile(true);
    }
  }
  function toggle(f: Film) {
    if (plan.includes(f)) {
      if (tab === "saved" && !film) {
        const i = plan.indexOf(f);
        const neighbour = plan[i + 1] ?? plan[i - 1];
        focusNext.current = neighbour ? "remove-" + neighbour.id : "browse";
      }
      update(
        plan.filter((other) => other !== f),
        f.title + " removed from your schedule.",
      );
    } else {
      const overlap = clashes(f, plan);
      update(
        [...plan, f],
        f.title +
          " saved." +
          (overlap.length
            ? " Clashes with " + overlap.map((o) => o.title).join(", ") + "."
            : ""),
      );
    }
  }
  function saveButton(f: Film, inSchedule = false) {
    const saved = plan.includes(f);
    return (
      <IconButton
        id={inSchedule ? "remove-" + f.id : undefined}
        className={
          inSchedule
            ? undefined
            : saved
              ? styles.bookmark + " " + styles.saved
              : styles.bookmark
        }
        variant={saved ? "accent" : "subtle"}
        label={(saved ? "Remove " : "Save ") + f.title}
        icon={<Bookmark filled={saved} />}
        onClick={() => toggle(f)}
      />
    );
  }
  function conflict(f: Film) {
    const overlap = clashes(f, plan);
    if (overlap.length)
      return (
        <Text className={styles.warning} variant="caption">
          {plan.includes(f) ? "Clashes with " : "Overlaps "}
          {overlap.map((o) => o.title).join(", ")}
        </Text>
      );
  }
  function link(f: Film, group: string) {
    return {
      href: "#festival/" + group + "/" + f.id,
      id: "link-" + group + "-" + f.id,
      onClick: open,
    };
  }
  function showDay(d: number) {
    return (
      <Stack>
        <Text as="p" variant="caption">
          {dates[d]} · The Lantern Cinema
        </Text>
        <TileCollection
          role="group"
          aria-label={dates[d] + " screenings"}
          className={styles.grid}
          items={programme
            .filter((f) => f.day === d)
            .map((f, i, films) => {
              const overlap = clashes(f, plan);
              const state = overlap.length
                ? (plan.includes(f) ? "Clashes with " : "Overlaps ") +
                  overlap.map((o) => o.title).join(", ")
                : plan.includes(f)
                  ? "Saved"
                  : "";
              return {
                id: f.id,
                wide: i === 0 || i === films.length - 1,
                content: (
                  <ContentTile action={saveButton(f)}>
                    <BoardLink
                      {...link(f, days[d])}
                      className={styles.tile}
                      label={f.title}
                      aria-label={[f.title, when(f), f.venue, f.genre, state]
                        .filter(Boolean)
                        .join(", ")}
                      context={
                        <span className={styles.slot}>
                          {when(f).slice(0, 5)}
                          <span className={styles.end}>{when(f).slice(5)}</span>
                        </span>
                      }
                      artwork={<Poster index={f.art} />}
                      updateKey={state}
                      labelClassName={styles.label}
                      bodyClassName={styles.info}
                    >
                      <span>
                        {f.venue}
                        <span className={styles.genre}> · {f.genre}</span>
                      </span>
                      {state && (
                        <span
                          className={
                            overlap.length ? styles.warning : styles.time
                          }
                        >
                          {state}
                        </span>
                      )}
                    </BoardLink>
                  </ContentTile>
                ),
              };
            })}
        />
      </Stack>
    );
  }
  function schedule() {
    if (!plan.length)
      return (
        <EmptyState
          headingLevel={3}
          title="your schedule is empty"
          description="Use the bookmark beside a film to save it here."
          icon={<Bookmark />}
          actions={
            <Button
              id="browse"
              variant="accent"
              onClick={() => {
                focusNext.current = "friday";
                choose("friday");
              }}
            >
              Browse Friday
            </Button>
          }
        />
      );
    return (
      <Stack gap="loose">
        {pairs.length ? (
          <MessageBanner
            tone="warning"
            heading={pairs.length === 1 ? "1 clash" : pairs.length + " clashes"}
          >
            Remove one screening from each overlapping pair using its bookmark.
          </MessageBanner>
        ) : (
          <Text as="p" className={styles.time}>
            No clashes in your schedule.
          </Text>
        )}
        <Reflow>
          {days.map((day, d) => {
            const films = plan.filter((f) => f.day === d);
            if (!films.length) return null;
            return (
              <div key={day} className={styles.group}>
                <SectionHeader level={3} id={"saved-" + d}>
                  {dates[d]}
                </SectionHeader>
                <List aria-labelledby={"saved-" + d}>
                  {films.map((f) => {
                    const { href, ...props } = link(f, "saved");
                    return (
                      <ListItem
                        key={f.id}
                        data-reflow={f.id}
                        title={f.title}
                        leading={<Poster index={f.art} />}
                        description={
                          <span id={"info-" + f.id}>
                            {when(f)} · {f.venue}
                            <br />
                            {conflict(f)}
                          </span>
                        }
                        action={{
                          type: "link",
                          href,
                          props: {
                            ...props,
                            "aria-label": f.title,
                            "aria-describedby": "info-" + f.id,
                          },
                        }}
                        actions={saveButton(f, true)}
                      />
                    );
                  })}
                </List>
              </div>
            );
          })}
        </Reflow>
      </Stack>
    );
  }
  function details(f: Film) {
    const saved = plan.includes(f);
    const overlap = clashes(f, plan);
    return (
      <Stack gap="loose">
        <div className={styles.back}>
          <BackButton
            label="Back to programme"
            id="festival-back"
            onClick={back}
          />
          <Text>afterimage / {tab}</Text>
        </div>
        <div className={styles.detail}>
          <div className={styles.large}>
            <Poster index={f.art} />
          </div>
          <Stack>
            <PageHeader
              level={2}
              heading={f.title}
              context={dates[f.day] + " · " + f.genre}
            />
            <Text as="p" variant="title" className={styles.time}>
              {when(f)}
            </Text>
            <Text as="p">{f.venue} · The Lantern Cinema</Text>
            <Text as="p" variant="lead">
              {f.synopsis}
            </Text>
            <Text as="p" variant="caption">
              Directed by {f.director} · {f.runtime} min
            </Text>
            <Button
              id="festival-toggle"
              variant={saved ? "outlined" : "accent"}
              onClick={() => toggle(f)}
            >
              {saved ? "Remove from schedule" : "Save to schedule"}
            </Button>
            {!!overlap.length && (
              <MessageBanner
                tone="warning"
                heading={saved ? "Schedule clash" : "Times overlap"}
                actions={
                  <Button
                    onClick={() => {
                      focusNext.current = "festival-toggle";
                      update(
                        [
                          ...plan.filter(
                            (o) => o !== f && !overlap.includes(o),
                          ),
                          f,
                        ],
                        f.title + " kept. Overlapping screenings removed.",
                      );
                    }}
                  >
                    Keep {f.title} only
                  </Button>
                }
              >
                {overlap.map((o) => (
                  <div key={o.id}>
                    {o.title} · {when(o)} · {o.venue}
                  </div>
                ))}
              </MessageBanner>
            )}
          </Stack>
        </div>
      </Stack>
    );
  }
  return (
    <Theme mode="dark" className={styles.festival}>
      <Stack width="app" inset gap="loose">
        <div role="status" className={styles.sr}>
          {notice}
        </div>
        {volatile && (
          <MessageBanner tone="warning">
            Your browser blocked storage. Saves last for this visit only.
          </MessageBanner>
        )}
        <ViewTransition
          viewKey={film?.id ?? "guide"}
          direction={film ? "forward" : "backward"}
          onSettled={restore}
        >
          {film ? (
            details(film)
          ) : (
            <Stack gap="loose">
              <PageHeader
                level={2}
                heading="afterimage"
                size="hero"
                context={
                  <span className={styles.brand}>
                    <Mark /> Film festival · 18–20 June 2027
                  </span>
                }
              />
              <Pivot value={tab} onValueChange={choose}>
                <PivotList variant="display" aria-label="Festival programme">
                  {tabs.map((name, i) => (
                    <PivotTrigger
                      key={name}
                      value={name}
                      ref={(el) => {
                        triggers.current[name] = el;
                      }}
                      aria-label={
                        name === "saved"
                          ? "saved " +
                            plan.length +
                            (pairs.length ? ", schedule clash" : "")
                          : dates[i]
                      }
                    >
                      <span>
                        <span className={styles.full}>{name}</span>
                        <span className={styles.short}>
                          {i < 3 ? name.slice(0, 3) : name}
                        </span>
                        {name === "saved" && (
                          <span
                            className={
                              pairs.length ? styles.warning : styles.time
                            }
                          >
                            {" "}
                            {plan.length}
                            {pairs.length ? "!" : ""}
                          </span>
                        )}
                      </span>
                    </PivotTrigger>
                  ))}
                </PivotList>
                {days.map((day, i) => (
                  <PivotPanel key={day} value={day}>
                    {showDay(i)}
                  </PivotPanel>
                ))}
                <PivotPanel value="saved">{schedule()}</PivotPanel>
              </Pivot>
            </Stack>
          )}
        </ViewTransition>
      </Stack>
    </Theme>
  );
}
