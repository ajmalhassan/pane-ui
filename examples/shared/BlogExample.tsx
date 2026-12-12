"use client";

import { useEffect, useRef, useState } from "react";
import {
  PageHeader,
  ViewTransition,
  Pivot,
  PivotList,
  PivotPanel,
  PivotTrigger,
  Stack,
  Text,
  BackButton,
  Button,
  EmptyState,
  Field,
  TextField,
  Theme,
} from "@pane-ui/react";
import s from "./Blog.module.css";

const stories = [
  {
    id: "night",
    topic: "Places",
    title: "The city after the last train",
    summary:
      "On the hour when a familiar route starts to look like a different city.",
    date: "2026-11-18",
    label: "18 Nov 2026",
    paragraphs: [
      "At 12:43 the last train pulls out, taking the rattle of the tracks with it. From the bridge, I can suddenly hear the bakery’s extractor fan and find the canal by sound. I walk this way most nights, but usually the train gets here first.",
      "Past the station, the only light comes from a tailor’s window. There’s a hand-lettered sign listing the price for hems. When I stop to read it, a worker stacking chairs in the café next door waves. We’ve seen each other plenty of times. I had never stopped long enough to wave back.",
      "Try a short loop from somewhere you already know well, at a quiet hour that feels comfortable. Leave time to stop once. You’ll probably come home with a better map of the same few streets.",
    ],
  },
  {
    id: "type",
    topic: "Design",
    title: "What a letter can carry",
    summary: "Three ways to look closely at the lettering on a shopfront.",
    date: "2026-11-09",
    label: "9 Nov 2026",
    paragraphs: [
      "The word BREAD above the corner bakery is narrow enough to fit between two brackets. The painter spent the extra space on the places that needed it. There’s more room beside the A than beside the upright of the B.",
      "Look for three things on your next walk. Where do the letters appear tighter than they actually are? Which shapes repeat? And what did the maker have to work around, from door frames to old screw holes?",
      "I keep a few examples to look at before setting a headline. The bakery sign reminds me to print the headline at size and to read it from across the room before adjusting the spacing a second time.",
    ],
  },
  {
    id: "ferry",
    topic: "Places",
    title: "A ferry on a workday",
    summary:
      "A short crossing and the pleasure of having twelve minutes to look out a window.",
    date: "2026-10-29",
    label: "29 Oct 2026",
    paragraphs: [
      "On Tuesdays I take the ferry across the river before work. The crossing is twelve minutes, long enough for the buildings to disappear behind the warehouses and short enough that there’s no point opening my laptop.",
      "Last week someone left a newspaper folded open to the weather. Through the window I watched a stripe of rain cross the river, then looked down to see it marked as a pale blue dot. The two views of the day lined up for about a second.",
    ],
  },
  {
    id: "paper",
    topic: "Practice",
    title: "Keep one page blank",
    summary:
      "A small notebook habit for projects that refuse to stay in their lanes.",
    date: "2026-10-17",
    label: "17 Oct 2026",
    paragraphs: [
      "I used to start every notebook with an index. By page ten I would already have three overlapping projects and a sketch of the kitchen shelves sharing a spread.",
      "Now I leave the facing page open whenever a new project appears. It gives me somewhere to write the question I didn’t know to ask when I started, or to number the next spread if the work carries on there.",
      "If you’re trying this in a notebook you already use, just leave the next right-hand page free. When the work changes shape, you’ll have room close at hand.",
    ],
  },
] as const;

const filters = ["All", "Places", "Design", "Practice", "Saved"] as const;

type Story = (typeof stories)[number];

function Cover({ story }: { story: Story["id"] }) {
  return (
    <svg
      className={s.cover}
      data-story={story}
      viewBox="0 0 320 180"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {story === "night" && (
        <>
          <circle cx="230" cy="43" r="27" fill="#e8b979" />
          <path
            d="M0 128 84 107v-23h18v26l25-9V69h22v36l30 7v-21h17v27l124 19v43H0Z"
            fill="#292a25"
          />
          <path d="m-20 153 370-31v12L-20 175Z" fill="#9d633d" />
          <path
            d="m-20 159 370-30M42 159v21m56-27v27m63-32v32m68-35v35m66-40v40"
            stroke="#e8b979"
            fill="none"
          />
          <path d="M140 140v-15q0-5 5-5h54l13 7v8Z" fill="#ead9a9" />
          <path
            d="M148 126h7m5 0h7m5 0h7m5 0h7"
            stroke="#292a25"
            strokeWidth="2"
          />
        </>
      )}
      {story === "type" && (
        <>
          <path
            d="M48 149h224M48 111h224M48 30h224"
            stroke="#60553c"
            strokeDasharray="4 5"
          />
          <path
            d="M108 148 152 32h12l48 116m-84-40h65"
            stroke="#ebbc72"
            strokeWidth="5"
            fill="none"
          />
          <path d="M88 148h46m56 0h42" stroke="#ebbc72" strokeWidth="8" />
          <circle cx="158" cy="32" r="3" fill="#f7e2b1" />
        </>
      )}
      {story === "ferry" && (
        <>
          <circle cx="221" cy="49" r="23" fill="#dfb584" />
          <path d="M0 97h320v83H0Z" fill="#2e5549" />
          <path
            d="M0 127q40-10 80 0t80 0 80 0 80 0M0 150q40-10 80 0t80 0 80 0 80 0"
            fill="none"
            stroke="#94a477"
          />
          <path d="M97 97h130l-17 22h-95zm25-1V78h66l14 18Z" fill="#e9c694" />
          <path d="M131 85h12m7 0h12m7 0h12" stroke="#2e5549" strokeWidth="4" />
        </>
      )}
      {story === "paper" && (
        <>
          <path
            d="M159 54q-43-25-98-12v107q58-13 98 9 42-22 100-9V42q-55-13-100 12Z"
            fill="#e5ba84"
          />
          <path
            d="M159 55v103M77 67q40-8 66 6m-66 8q40-8 66 6m-66 8q40-8 66 6m-66 8q40-8 66 6"
            fill="none"
            stroke="#835542"
          />
        </>
      )}
    </svg>
  );
}

export function BlogExample() {
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Story | null>(null);
  const [saved, setSaved] = useState<Story["id"][]>([]);
  const returnId = useRef<Story["id"] | null>(null);
  const articleTitle = useRef<HTMLHeadingElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const openers = useRef(new Map<Story["id"], HTMLButtonElement>());
  const normalizedQuery = query.trim().toLowerCase();
  function resultsFor(category: string) {
    return stories.filter(
      (story) =>
        (category === "All" ||
          (category === "Saved"
            ? saved.includes(story.id)
            : story.topic === category)) &&
        [story.title, story.summary, story.topic, ...story.paragraphs]
          .join(" ")
          .toLowerCase()
          .includes(normalizedQuery),
    );
  }

  useEffect(() => {
    if (selected) articleTitle.current?.focus();
    else if (returnId.current) {
      (openers.current.get(returnId.current) ?? search.current)?.focus();
      returnId.current = null;
    }
  }, [selected]);

  return (
    <Theme mode="dark" accent="orange" className={s.frame}>
      <Stack inset gap="normal" className={s.journal}>
        <PageHeader
          level={2}
          context="The observation journal"
          heading="field notes"
          size="hero"
          className={s.masthead}
          actions={<Text variant="caption">Autumn 2026</Text>}
        />
        <ViewTransition
          viewKey={selected?.id ?? "stories"}
          direction={selected ? "forward" : "backward"}
        >
          {selected ? (
            <article className={s.reader}>
              <div className={s.readerBar}>
                <BackButton
                  label="Back to stories"
                  onClick={() => setSelected(null)}
                />
                <Button
                  onClick={() =>
                    setSaved((current) =>
                      current.includes(selected.id)
                        ? current.filter((id) => id !== selected.id)
                        : [...current, selected.id],
                    )
                  }
                  aria-pressed={saved.includes(selected.id)}
                >
                  Save story
                </Button>
              </div>
              <p className={s.meta}>
                {selected.topic} <span aria-hidden="true">·</span>{" "}
                <time dateTime={selected.date}>{selected.label}</time>
              </p>
              <h3 ref={articleTitle} tabIndex={-1}>
                {selected.title}
              </h3>
              <Text as="p" variant="lead" className={s.dek}>
                {selected.summary}
              </Text>
              <Cover story={selected.id} />
              <Stack className={s.copy}>
                {selected.paragraphs.map((paragraph) => (
                  <Text as="p" key={paragraph}>
                    {paragraph}
                  </Text>
                ))}
              </Stack>
            </article>
          ) : (
            <Pivot value={filter} onValueChange={setFilter}>
              <div className={s.tools}>
                <PivotList aria-label="Filter stories" className={s.filters}>
                  {filters.map((entry) => (
                    <PivotTrigger key={entry} value={entry}>
                      {entry}
                    </PivotTrigger>
                  ))}
                </PivotList>
                <Field label="Search stories" className={s.search}>
                  <TextField
                    ref={search}
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                </Field>
              </div>
              {filters.map((entry) => {
                const visible = resultsFor(entry);
                return (
                  <PivotPanel key={entry} value={entry} className={s.results}>
                    {entry === "Saved" && (
                      <p className={s.savedNote}>
                        Saved stories stay here until you reload this demo.
                      </p>
                    )}
                    <p role="status" className={s.count}>
                      {visible.length}{" "}
                      {visible.length === 1 ? "story" : "stories"}
                    </p>
                    {visible.length ? (
                      <div className={s.stories}>
                        {visible.map((story) => (
                          <article className={s.story} key={story.id}>
                            <Cover story={story.id} />
                            <div className={s.storyText}>
                              <p className={s.meta}>
                                {story.topic} <span aria-hidden="true">·</span>{" "}
                                <time dateTime={story.date}>{story.label}</time>
                              </p>
                              <h3>
                                <Button
                                  className={s.storyLink}
                                  variant="subtle"
                                  ref={
                                    entry === filter
                                      ? (element) => {
                                          if (element)
                                            openers.current.set(
                                              story.id,
                                              element,
                                            );
                                          else openers.current.delete(story.id);
                                        }
                                      : undefined
                                  }
                                  onClick={() => {
                                    returnId.current = story.id;
                                    setSelected(story);
                                  }}
                                >
                                  {story.title}
                                  <span aria-hidden="true">↗</span>
                                </Button>
                              </h3>
                              <p className={s.summary}>{story.summary}</p>
                            </div>
                          </article>
                        ))}
                      </div>
                    ) : (
                      <EmptyState
                        title={
                          entry === "Saved" && !query
                            ? "No saved stories"
                            : "No matching stories"
                        }
                        description="Browse all stories to find something to read."
                        actions={
                          <Button
                            onClick={() => {
                              setFilter("All");
                              setQuery("");
                              search.current?.focus();
                            }}
                          >
                            Show all stories
                          </Button>
                        }
                      />
                    )}
                  </PivotPanel>
                );
              })}
            </Pivot>
          )}
        </ViewTransition>
      </Stack>
    </Theme>
  );
}
