"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  Theme,
  PageHeader,
  Text,
  Stack,
  Tile,
  TileLink,
  TileGrid,
  TileHub,
  TileBoard,
  EditableTileBoard,
  useTileLayout,
  type TileEditAction,
  BoardButton,
  RevealTile,
  LiveTile,
  Pressable,
  Button,
  IconButton,
  BackButton,
  AppBar,
  AppBarAction,
  AppBarLink,
  AppBarOverflow,
  Transition,
  Stagger,
  Pivot,
  PivotList,
  PivotTrigger,
  PivotPanel,
  Panorama,
  TileSequence,
  ProgressDots,
  Field,
  Label,
  FieldDescription,
  FieldError,
  TextField,
  TextArea,
  Select,
  Slider,
  Checkbox,
  Switch,
  RadioGroup,
  Progress,
  ProgressRing,
  MessageBanner,
  Dialog,
  AlertDialog,
  Menu,
  Popover,
  List,
  ListItem,
  SectionHeader,
  EmptyState,
} from "@pane-ui/react";
import styles from "./ComponentPreview.module.css";

function PlusIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path d="M12 4v16M4 12h16" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

export const previewNames = [
  "theme",
  "typography",
  "tile-hub",
  "board-width",
  "tile-editor",
  "tiles",
  "reveal-tile",
  "live-tile",
  "pressable",
  "buttons",
  "app-bar",
  "transition",
  "pivot",
  "panorama",
  "tile-sequence",
  "progress-dots",
  "fields",
  "select-slider",
  "selection",
  "progress",
  "message-banner",
  "dialog",
  "floating",
  "list",
] as const;
export type PreviewName = (typeof previewNames)[number];

/** Each preview owns its state; the scoped Theme is independent of the docs shell. */
export function ComponentPreview({ name }: { name: PreviewName }) {
  return (
    <div className={styles.frame} data-component-preview={name}>
      <div className={styles.caption}>
        Interactive example <span>React 19 · local alpha</span>
      </div>
      <Theme mode="dark" accent="blue" className={styles.surface}>
        <PreviewContent name={name} />
      </Theme>
    </div>
  );
}

function PreviewContent({ name }: { name: PreviewName }) {
  const id = useId();
  const [count, setCount] = useState(0);
  const [enabled, setEnabled] = useState(true);
  const [open, setOpen] = useState(false);
  const [alertOpen, setAlertOpen] = useState(false);
  const [choice, setChoice] = useState("daily");
  const [text, setText] = useState("Weekend notes");
  const [status, setStatus] = useState("Ready");
  const trigger = useRef<HTMLButtonElement>(null);
  const alertTrigger = useRef<HTMLButtonElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const reveal = useRef<HTMLButtonElement>(null);
  const stack = (children: React.ReactNode) => (
    <div className={styles.stack}>{children}</div>
  );
  const row = (children: React.ReactNode) => (
    <div className={styles.row}>{children}</div>
  );

  switch (name) {
    case "tile-editor":
      return <BoardEditor />;
    case "board-width":
      return <BoardWidth />;
    case "tile-hub":
      return <ReadingLight />;
    case "typography":
      return (
        <Stack gap="loose">
          <PageHeader
            level={2}
            size={enabled ? "compact" : "hero"}
            heading="reading room"
            context="City library"
            actions={
              <Button
                aria-pressed={enabled}
                onClick={() => setEnabled(!enabled)}
              >
                Compact title
              </Button>
            }
          />
          <Stack gap="tight">
            <Text variant="metric">12</Text>
            <Text as="p" variant="caption">
              books on hold
            </Text>
          </Stack>
        </Stack>
      );
    case "theme":
      return stack(
        <>
          <Button onClick={() => setEnabled(!enabled)}>
            Use {enabled ? "light" : "dark"} theme
          </Button>
          <Theme
            mode={enabled ? "dark" : "light"}
            accent="violet"
            className={styles.nested}
          >
            <p>A theme belongs to this subtree.</p>
            <Button variant="accent">Violet accent</Button>
          </Theme>
        </>,
      );
    case "tiles":
      return (
        <TileGrid>
          <Tile label="weather">24°</Tile>
          <TileLink href="/examples" label="examples">
            Explore
          </TileLink>
          <Tile label="weekend" size="wide" accent="subtle">
            A little more room.
          </Tile>
        </TileGrid>
      );
    case "reveal-tile":
      return (
        <div className={styles.tile}>
          <RevealTile
            label="forecast"
            front="24°"
            back="Clear skies"
            onRevealedChange={(value) =>
              setStatus(value ? "Forecast revealed" : "Temperature visible")
            }
          />
          <p role="status" className={styles.note}>
            {status}
          </p>
        </div>
      );
    case "live-tile":
      return (
        <TileGrid>
          <LiveTile
            label="weekend"
            accessibleLabel="Weekend plans: walk by the coast, then meet friends for lunch."
            items={["Coastal walk", "Lunch with friends"]}
          />
        </TileGrid>
      );
    case "pressable":
      return stack(
        <>
          <Pressable onClick={() => setCount(count + 1)}>
            Add a moment
          </Pressable>
          <p role="status">{count} moments added</p>
        </>,
      );
    case "buttons":
      return stack(
        <>
          {row(
            <>
              <Button variant="accent" onClick={() => setCount(count + 1)}>
                Add note
              </Button>
              <IconButton
                label="Add another note"
                icon={<PlusIcon />}
                onClick={() => setCount(count + 1)}
              />
              <BackButton
                label="Back to initial state"
                onClick={() => setCount(0)}
              />
              <Button disabled>Unavailable</Button>
            </>,
          )}
          <p role="status">{count} notes added</p>
          <Switch
            label="Show loading state"
            checked={open}
            onChange={(event) => setOpen(event.target.checked)}
          />
          <Button loading={open}>Save notes</Button>
        </>,
      );
    case "app-bar":
      return stack(
        <>
          <AppBar>
            <AppBarAction
              label="add"
              icon={<PlusIcon />}
              onClick={() => setStatus("New item added")}
            />
            <AppBarLink href="/examples" label="examples" icon={<PlusIcon />} />
            <AppBarOverflow open={open} onOpenChange={setOpen}>
              <Button
                onClick={() => {
                  setStatus("Items archived");
                  setOpen(false);
                }}
              >
                Archive
              </Button>
            </AppBarOverflow>
          </AppBar>
          <p role="status">{status}</p>
        </>,
      );
    case "transition":
      return stack(
        <>
          <Button onClick={() => setEnabled(!enabled)}>
            {enabled ? "Hide" : "Show"} content
          </Button>
          <Transition
            show={enabled}
            preset="turnstile"
            onEntered={() => setStatus("Entrance completed")}
            onExited={() => setStatus("Exit completed")}
          >
            <Stagger show>
              <p>Messages</p>
              <p>People</p>
              <p>Photos</p>
            </Stagger>
          </Transition>
          <p role="status">{status}</p>
        </>,
      );
    case "pivot":
      return (
        <Pivot defaultValue="recent">
          <PivotList aria-label="Notes view">
            <PivotTrigger value="recent">recent</PivotTrigger>
            <PivotTrigger value="saved">saved</PivotTrigger>
          </PivotList>
          <PivotPanel value="recent">
            <p>Your latest ideas, together.</p>
          </PivotPanel>
          <PivotPanel value="saved">
            <p>One note saved for later.</p>
          </PivotPanel>
        </Pivot>
      );
    case "panorama":
      return (
        <Panorama
          aria-label="Your day"
          items={[
            {
              id: "today",
              label: "today",
              children: <p>Make time for a walk. The afternoon is yours.</p>,
            },
            {
              id: "people",
              label: "people",
              children: <p>Maya and Sam are meeting for lunch.</p>,
            },
            {
              id: "places",
              label: "places",
              children: <p>The coast, the park, somewhere new.</p>,
            },
          ]}
        />
      );
    case "tile-sequence":
      return stack(
        <>
          <Button onClick={() => setEnabled(!enabled)}>
            {enabled ? "Depart" : "Return"}
          </Button>
          <TileSequence
            show={enabled}
            direction={enabled ? "backward" : "forward"}
            onEntered={() => setStatus("Tiles returned")}
            onExited={() => setStatus("Departure completed")}
            items={[
              { id: "notes", content: <Tile label="notes">3</Tile> },
              {
                id: "photos",
                content: (
                  <Tile label="photos" accent="subtle">
                    12
                  </Tile>
                ),
              },
              {
                id: "day",
                size: "wide",
                content: (
                  <Tile label="today" size="wide">
                    A clear morning
                  </Tile>
                ),
              },
            ]}
          />
          <p role="status">{status}</p>
        </>,
      );
    case "progress-dots":
      return stack(
        <>
          <Switch
            label="Loading"
            checked={enabled}
            onChange={(event) => setEnabled(event.target.checked)}
          />
          {enabled ? (
            <ProgressDots label="Loading your collection" />
          ) : (
            <p>Collection ready.</p>
          )}
        </>,
      );
    case "fields":
      return stack(
        <>
          <Field
            label="Collection name"
            description="Choose a name you will remember."
            error={text.trim() ? undefined : "Enter a collection name."}
            required
          >
            <TextField
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
          </Field>
          <Field label="Notes">
            <TextArea placeholder="What made this day special?" />
          </Field>
          <div>
            <Label htmlFor={`${id}-custom`}>A custom field</Label>
            <TextField
              id={`${id}-custom`}
              aria-describedby={`${id}-help ${id}-error`}
              aria-invalid="true"
              defaultValue=""
            />
            <FieldDescription id={`${id}-help`}>
              These associations are explicit.
            </FieldDescription>
            <FieldError id={`${id}-error`}>
              Add a short title before continuing.
            </FieldError>
          </div>
        </>,
      );
    case "select-slider":
      return stack(
        <>
          <Field label="View">
            <Select
              value={choice}
              onChange={(event) => setChoice(event.target.value)}
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </Select>
          </Field>
          <Field label={`Volume: ${count}%`}>
            <Slider
              min={0}
              max={100}
              step={5}
              value={count}
              onChange={(event) => setCount(Number(event.target.value))}
            />
          </Field>
        </>,
      );
    case "selection":
      return stack(
        <>
          <Checkbox label="Include photos" defaultChecked />
          <Switch label="Sync this collection" defaultChecked />
          <RadioGroup
            label="Delivery"
            name={`${id}-delivery`}
            value={choice}
            onValueChange={setChoice}
            options={[
              { value: "daily", label: "Daily" },
              { value: "weekly", label: "Weekly" },
            ]}
          />
          <p role="status">Delivery: {choice}</p>
        </>,
      );
    case "progress":
      return stack(
        <>
          <Field label={`Download: ${count}%`}>
            <Slider
              min={0}
              max={100}
              value={count}
              onChange={(event) => setCount(Number(event.target.value))}
            />
          </Field>
          <Progress label="Downloading collection" value={count} />
          {row(
            <>
              <ProgressRing decorative value={count} />
              <ProgressRing label="Finding new photos" size="small" />
            </>,
          )}
        </>,
      );
    case "message-banner":
      return stack(
        <>
          <Button ref={reveal} onClick={() => setEnabled(true)}>
            Show message
          </Button>
          {enabled && (
            <MessageBanner
              tone="success"
              heading="Saved locally"
              onDismiss={() => {
                setEnabled(false);
                reveal.current?.focus();
              }}
              dismissLabel="Dismiss saved message"
            >
              Your sample collection is ready. Nothing was sent to a server.
            </MessageBanner>
          )}
        </>,
      );
    case "dialog":
      return stack(
        <>
          {row(
            <>
              <Button ref={trigger} onClick={() => setOpen(true)}>
                Edit collection
              </Button>
              <Button ref={alertTrigger} onClick={() => setAlertOpen(true)}>
                Delete sample
              </Button>
            </>,
          )}
          <p role="status">{status}</p>
          <Dialog
            open={open}
            onOpenChange={setOpen}
            title="Edit collection"
            description="Change the name of this local sample."
            initialFocusRef={input}
            finalFocusRef={trigger}
          >
            <Field label="Name">
              <TextField
                ref={input}
                value={text}
                onChange={(event) => setText(event.target.value)}
              />
            </Field>
            {row(
              <>
                <Button onClick={() => setOpen(false)}>Cancel</Button>
                <Button
                  variant="accent"
                  onClick={() => {
                    setStatus(`Saved: ${text}`);
                    setOpen(false);
                  }}
                >
                  Save
                </Button>
              </>,
            )}
          </Dialog>
          <AlertDialog
            open={alertOpen}
            onOpenChange={setAlertOpen}
            title="Delete sample?"
            description="This only changes the preview status. No files will be removed."
            initialFocusRef={cancel}
            finalFocusRef={alertTrigger}
          >
            {row(
              <>
                <Button ref={cancel} onClick={() => setAlertOpen(false)}>
                  Keep sample
                </Button>
                <Button
                  onClick={() => {
                    setStatus("Sample deleted in this preview");
                    setAlertOpen(false);
                  }}
                >
                  Delete sample
                </Button>
              </>,
            )}
          </AlertDialog>
        </>,
      );
    case "floating":
      return stack(
        <>
          {row(
            <>
              <Menu
                label="Collection actions"
                items={[
                  {
                    id: "save",
                    label: "Save for later",
                    onSelect: () => setStatus("Saved for later"),
                  },
                  {
                    id: "archive",
                    label: "Archive",
                    onSelect: () => setStatus("Collection archived"),
                  },
                  {
                    id: "share",
                    label: "Share",
                    disabled: true,
                    onSelect: () => {},
                  },
                ]}
              />
              <Popover label="Filter collection" title="Your view">
                {({ close }) => (
                  <div className={styles.stack}>
                    <Checkbox label="Only favorites" defaultChecked />
                    <Button onClick={close}>Done</Button>
                  </div>
                )}
              </Popover>
            </>,
          )}
          <p role="status">{status}</p>
        </>,
      );
    case "list":
      return stack(
        <>
          <SectionHeader level={3} id={`${id}-recent`} meta="2 notes">
            recent
          </SectionHeader>
          <List aria-labelledby={`${id}-recent`} animate>
            <ListItem
              title="Coastal walk"
              description="A note from Sunday"
              action={{
                type: "button",
                props: { onClick: () => setStatus("Opened Coastal walk") },
              }}
              actions={
                <IconButton
                  label="Save Coastal walk"
                  icon={<PlusIcon />}
                  onClick={() => setStatus("Saved Coastal walk")}
                />
              }
            />
            <ListItem
              title="Weekend plans"
              meta="Draft"
              action={{
                type: "button",
                props: { onClick: () => setStatus("Opened Weekend plans") },
              }}
            />
          </List>
          <p role="status">{status}</p>
          <EmptyState
            title="No archived notes"
            description="Archived notes will appear here."
            headingLevel={3}
          />
        </>,
      );
  }
}

function ReadingLight() {
  const [page, setPage] = useState<string | null>(null);
  const [on, setOn] = useState(false);
  const [level, setLevel] = useState(65);

  return (
    <TileHub
      heading="bedside"
      level={2}
      value={page}
      onValueChange={setPage}
      groups={[
        {
          rows: ["lamp lamp level"],
          items: [
            {
              id: "lamp",
              label: "reading light",
              style: { background: on ? "#b24400" : "#343644" },
              "aria-pressed": on,
              onClick: () => setOn(!on),
              updateKey: String(on),
              children: <Text variant="title">{on ? "on" : "off"}</Text>,
            },
            {
              id: "level",
              label: "brightness",
              "aria-label": "brightness " + level + "%",
              children: <Text variant="metric">{level}%</Text>,
              detail: (
                <Field label={"Brightness " + level + "%"}>
                  <Slider
                    min={1}
                    value={level}
                    onChange={(event) =>
                      setLevel(event.currentTarget.valueAsNumber)
                    }
                  />
                </Field>
              ),
            },
          ],
        },
      ]}
    />
  );
}

function BoardWidth() {
  const frame = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(720);
  const [requested, setRequested] = useState(640);
  const [lights, setLights] = useState(["desk"]);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      setAvailable(Math.floor(entry.contentRect.width));
    });
    observer.observe(frame.current!);
    return () => observer.disconnect();
  }, []);
  const width = Math.min(available, requested);
  return (
    <div ref={frame} className={styles.stack}>
      {available > 240 && (
        <Field label={`Board width · ${width}px`}>
          <Slider
            min={240}
            max={Math.min(available, 720)}
            value={width}
            aria-valuetext={width + " pixels"}
            onChange={(event) =>
              setRequested(event.currentTarget.valueAsNumber)
            }
          />
        </Field>
      )}
      <div style={{ width, maxWidth: "100%" }}>
        <TileBoard
          linearize
          groups={[
            {
              rows: ["desk desk wall shelf"],
              rowsAt: { narrow: ["desk desk", "wall shelf"] },
              items: ["desk", "wall", "shelf"].map((id) => {
                const on = lights.includes(id);
                return {
                  id,
                  content: (
                    <BoardButton
                      label={id}
                      aria-pressed={on}
                      onClick={() =>
                        setLights(
                          on
                            ? lights.filter((light) => light !== id)
                            : [...lights, id],
                        )
                      }
                      style={{ background: on ? "#b24400" : "#343644" }}
                      updateKey={String(on)}
                    >
                      <Text variant="title">{on ? "on" : "off"}</Text>
                    </BoardButton>
                  ),
                };
              }),
            },
          ]}
        />
      </div>
    </div>
  );
}

const tinyCell = { columns: 1, rows: 1 };
const squareCell = { columns: 2, rows: 2 };
const wideCell = { columns: 4, rows: 2 };
const shortcuts = [
  {
    id: "next",
    label: "Up next",
    color: "#00599c",
    sizes: [wideCell, squareCell, tinyCell],
    path: "M4 5h16v16H4zM4 10h16M8 2v6m8-6v6",
  },
  {
    id: "music",
    label: "Music",
    color: "#9b1750",
    sizes: [squareCell, tinyCell, wideCell],
    path: "M9 18V6l12-3v12M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0m12-3a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  },
  {
    id: "mail",
    label: "Mail",
    color: "#006a76",
    sizes: [squareCell, tinyCell, wideCell],
    path: "M2 5h20v14H2zM2 5l10 8L22 5",
  },
  {
    id: "camera",
    label: "Camera",
    color: "#63359a",
    sizes: [tinyCell, squareCell],
    path: "M2 7h5l2-3h6l2 3h5v13H2zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  },
  {
    id: "map",
    label: "Map",
    color: "#16734f",
    sizes: [tinyCell, squareCell],
    path: "M19 9q0 5-7 13Q5 14 5 9a7 7 0 0 1 14 0M14 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  },
  {
    id: "tasks",
    label: "Tasks",
    color: "#a63c13",
    sizes: [squareCell, tinyCell, wideCell],
    path: "m3 12 6 6L21 5",
  },
  {
    id: "clock",
    label: "Clock",
    color: "#00599c",
    sizes: [tinyCell, squareCell],
    path: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
  },
  {
    id: "photos",
    label: "Photos",
    color: "#9b1750",
    sizes: [tinyCell, squareCell],
    path: "M2 4h20v16H2zM2 17l7-7 5 6 3-3 5 5M17 8v2",
  },
];
const defaultShortcuts = shortcuts.map(({ id, sizes }) => ({
  id,
  span: sizes[0],
}));

function BoardEditor() {
  const board = useTileLayout({
    tiles: shortcuts,
    initialLayout: defaultShortcuts,
  });
  const [editing, setEditing] = useState(false);
  const [selected, select] = useState("music");
  const [status, say] = useState("Hold a tile or choose Edit layout.");
  const index = board.layout.findIndex((item) => item.id === selected);
  function edit(action: TileEditAction) {
    if (!board.edit(action)) return;
    const label = shortcuts.find((item) => item.id === action.id)!.label;
    say(
      label +
        (action.type === "resize"
          ? " resized to " + action.span.columns + " by " + action.span.rows
          : action.type === "reorder"
            ? " moved to position " + (action.index + 1)
            : action.type === "pin"
              ? " pinned"
              : " unpinned"),
    );
  }
  function arrange(value: boolean) {
    setEditing(value);
    say(
      value
        ? "Drag to move. Use the lower arrow to resize."
        : "Hold a tile or choose Edit layout.",
    );
  }
  return (
    <div className={styles.stack}>
      <EditableTileBoard
        tiles={shortcuts}
        columns={6}
        columnsAt={{ narrow: 4 }}
        layout={board.layout}
        selectedId={selected}
        editing={editing}
        onEditingChange={arrange}
        onEdit={edit}
        onSelect={select}
        onActivate={(id) => {
          select(id);
          arrange(true);
        }}
        empty={<p>Pin a shortcut below.</p>}
        face={(tile, span) => ({
          style: { background: tile.color },
          treatment: "glyph",
          iconOnly: span.columns === 1,
          children:
            tile.id === "next" && span.columns > 2 ? (
              <Text variant="title">10:30 · Ferry</Text>
            ) : (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
              >
                <path d={tile.path} />
              </svg>
            ),
        })}
      />
      <div className={styles.row}>
        <Button onClick={() => arrange(!editing)}>
          {editing ? "Done" : "Edit layout"}
        </Button>
        {editing && (
          <>
            <Button
              disabled={index <= 0}
              onClick={() =>
                edit({ type: "reorder", id: selected, index: index - 1 })
              }
            >
              Earlier
            </Button>
            <Button
              disabled={index < 0 || index === board.layout.length - 1}
              onClick={() =>
                edit({ type: "reorder", id: selected, index: index + 1 })
              }
            >
              Later
            </Button>
            <Button
              disabled={!board.canUndo}
              onClick={() => {
                board.undo();
                say("Change undone.");
              }}
            >
              Undo
            </Button>
          </>
        )}
      </div>
      <p role="status">{status}</p>
      {board.layout.length < shortcuts.length && (
        <div className={styles.row}>
          {shortcuts
            .filter((tile) => !board.layout.some((item) => item.id === tile.id))
            .map(({ id, label }) => (
              <Button
                key={id}
                onClick={() => {
                  select(id);
                  setEditing(true);
                  edit({ type: "pin", id });
                }}
              >
                Pin {label}
              </Button>
            ))}
        </div>
      )}
    </div>
  );
}
