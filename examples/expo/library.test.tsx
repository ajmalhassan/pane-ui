import {
  planPhoneMotion,
  phoneSample,
  threadTransition,
  pageTransitions,
  profileTransition,
  phoneChangeMotion,
} from "@pane-ui/react-native";
import { useRef, useState } from "react";
import {
  Text as NativeText,
  Platform,
  PanResponder,
  type PanResponderGestureState,
  type GestureResponderEvent,
  StyleSheet,
  AccessibilityInfo,
  Dimensions,
  AppState,
  BackHandler,
  Animated,
} from "react-native";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react-native";
import {
  Button,
  Checkbox,
  RadioGroup,
  PhoneFrame,
  PhoneStart,
  PhoneChange,
  FlipArtwork,
  StartPager,
  placeTiles,
  useTileLayout,
  useListDetailMotion,
  ListDetail,
  Gallery,
  useGalleryMotion,
  LiveTile,
  Panorama,
  PageHeader,
  Pivot,
  RevealTile,
  Text,
  Tile,
  TileBoard,
  TileHub,
  ContinuumTitle,
  Theme,
  Transition,
} from "@pane-ui/react-native";
import { defaultLayout } from "./StartTiles";
import Dashboard from "./Dashboard";
import App from "./App";
import { PhoneStudio } from "./PhoneStudio";
import Storage from "@react-native-async-storage/async-storage";
import { Phone81 } from "./Phone81";
import { Airwaves } from "./Airwaves";

jest.mock(
  "react-native-safe-area-context",
  () => require("react-native-safe-area-context/jest/mock").default,
);

beforeEach(async () => {
  await Storage.removeItem("pane-launcher-v1");
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(true);
});
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test("a completed task persists on returning to Start", async () => {
  await render(<Dashboard />);
  await fireEvent.press(screen.getByRole("button", { name: "Open tasks" }));
  await fireEvent.press(screen.getByRole("checkbox", { name: "Call Sam" }));
  expect(
    screen.getByRole("checkbox", { name: "Call Sam", checked: true }),
  ).toBeTruthy();
  await fireEvent.press(screen.getByRole("button", { name: "back to start" }));
  expect(screen.getByText("2")).toBeTruthy();
});

test("theme resolves accent text separately from the tile fill", async () => {
  const sample = (mode: "dark" | "light") => (
    <Theme mode={mode} accent="violet">
      <Text tone="accentText">sample</Text>
    </Theme>
  );
  await render(sample("dark"));
  expect(screen.getByText("sample")).toHaveStyle({ color: "#bd9aff" });
  await screen.rerender(sample("light"));
  expect(screen.getByText("sample")).toHaveStyle({ color: "#6138b1" });
});

test("disabled buttons cannot be activated", async () => {
  const press = jest.fn();
  await render(<Button label="save" onPress={press} disabled />);
  const button = screen.getByRole("button", { name: "save" });
  expect(button).toBeDisabled();
  await fireEvent.press(button);
  expect(press).not.toHaveBeenCalled();
});

test("reveal sends a request and displays only the controlled face", async () => {
  const change = jest.fn();
  const tile = (revealed: boolean) => (
    <RevealTile
      revealed={revealed}
      label="weather"
      onRevealedChange={change}
      front={<Text>clear</Text>}
      back={<Text>rain</Text>}
    />
  );
  await render(tile(false));
  await fireEvent.press(screen.getByRole("button"));
  expect(change).toHaveBeenCalledWith(true);
  expect(screen.queryByText("rain")).toBeNull();
  await screen.rerender(tile(true));
  expect(screen.getByRole("button", { expanded: true })).toBeTruthy();
  expect(screen.queryByText("clear")).toBeNull();
});

test.each([Pivot, Panorama])(
  "%p exposes only the selected panel and skips redundant changes",
  async (Tabs) => {
    const change = jest.fn();
    await render(
      <Tabs
        onValueChange={change}
        items={[
          { id: "one", label: "home", children: <Text>first</Text> },
          { id: "two", label: "apps", children: <Text>second</Text> },
        ]}
      />,
    );
    await fireEvent.press(screen.getByRole("tab", { name: "home" }));
    await fireEvent.press(screen.getByRole("tab", { name: "apps" }));
    expect(change).toHaveBeenCalledTimes(1);
    expect(change).toHaveBeenCalledWith("two");
    expect(
      screen.getByRole("tab", { name: "apps", selected: true }),
    ).toBeTruthy();
    expect(screen.queryByText("first")).toBeNull();
    expect(screen.getByText("second")).toBeTruthy();
  },
);

test("live tile suspends while paused, backgrounded or reduced", async () => {
  jest.useFakeTimers();
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(false);
  let notify: (value: "active" | "background") => void = () => {};
  const remove = jest.fn();
  jest.spyOn(AppState, "addEventListener").mockImplementation((_, handler) => {
    notify = handler;
    return { remove };
  });
  const tile = (reduceMotion = false) => (
    <Theme reduceMotion={reduceMotion}>
      <LiveTile
        label="rail"
        accessibleLabel="departures"
        intervalMs={1000}
        items={[<Text key="a">a</Text>, <Text key="b">b</Text>]}
      />
    </Theme>
  );
  const tick = () =>
    act(async () => {
      jest.advanceTimersByTime(1000);
    });
  await render(tile());
  await act(async () => notify("active"));
  await tick();
  expect(screen.getByText("b")).toBeTruthy();
  await fireEvent.press(screen.getByRole("button", { name: "departures" }));
  await tick();
  expect(screen.getByText("b")).toBeTruthy();
  await fireEvent.press(screen.getByRole("button"));
  await act(async () => notify("background"));
  await tick();
  expect(screen.getByText("b")).toBeTruthy();
  await act(async () => notify("active"));
  await tick();
  expect(screen.getByText("a")).toBeTruthy();
  await screen.rerender(tile(true));
  await tick();
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.getByText("a")).toBeTruthy();
  await screen.unmount();
  expect(remove).toHaveBeenCalled();
});

test("reversing an exit ignores the stale native completion callback", async () => {
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(false);
  const completions: ((result: { finished: boolean }) => void)[] = [];
  jest.spyOn(Animated, "timing").mockImplementation(() => ({
    start: (callback) => {
      if (callback) completions.push(callback);
    },
    stop: jest.fn(),
    reset: jest.fn(),
  }));
  const exited = jest.fn(),
    entered = jest.fn();
  const view = (show: boolean) => (
    <Theme>
      <Transition show={show} onExited={exited} onEntered={entered}>
        <Text>body</Text>
      </Transition>
    </Theme>
  );
  await render(view(true));
  await screen.rerender(view(false));
  await screen.rerender(view(true));
  await act(async () => completions.forEach((end) => end({ finished: true })));
  expect(exited).not.toHaveBeenCalled();
  expect(entered).toHaveBeenCalledTimes(1);
  expect(screen.getByText("body")).toBeTruthy();
});

test("appearance choices survive leaving settings", async () => {
  await render(<Dashboard />);
  await fireEvent.press(screen.getByRole("button", { name: "settings" }));
  await fireEvent.press(screen.getByRole("button", { name: "green" }));
  await fireEvent.press(screen.getByRole("button", { name: "Use light mode" }));
  await fireEvent.press(screen.getByRole("button", { name: "back to start" }));
  expect(screen.getByText("PANE UI")).toHaveStyle({ color: "#087546" });
});

test("an OS motion event wins over a late initial read and nested themes inherit the preference", async () => {
  let resolve!: (value: boolean) => void;
  jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockReturnValue(
    new Promise<boolean>((r) => {
      resolve = r;
    }),
  );
  let changed!: (value: boolean) => void;
  const remove = jest.fn();
  jest
    .spyOn(AccessibilityInfo, "addEventListener")
    .mockImplementation((event, listener) => {
      if (event === "reduceMotionChanged")
        changed = listener as (value: boolean) => void;
      return { remove };
    });
  await render(
    <Theme>
      <Theme accent="green">
        <LiveTile
          label="rail"
          accessibleLabel="times"
          items={[<Text key="a">a</Text>, <Text key="b">b</Text>]}
        />
      </Theme>
    </Theme>,
  );
  await act(async () => {
    changed(true);
    resolve(false);
  });
  expect(screen.queryByRole("button")).toBeNull();
  await act(async () => changed(false));
  expect(screen.getByRole("button", { name: "times" })).toBeTruthy();
  await screen.unmount();
  expect(remove).toHaveBeenCalledTimes(1);
});

test("accent tiles keep readable child colors in light mode", async () => {
  await render(
    <Theme mode="light">
      <Tile label="tasks">
        <Text>open tasks</Text>
      </Tile>
      <Tile accent="subtle" label="schedule">
        <Text>today</Text>
      </Tile>
    </Theme>,
  );
  expect(screen.getByText("open tasks")).toHaveStyle({ color: "#ffffff" });
  expect(screen.getByText("today")).toHaveStyle({ color: "#151619" });
});
test("localized live tile controls expose their state and action", async () => {
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(false);
  await render(
    <Theme>
      <LiveTile
        label="tren"
        accessibleLabel="Madrid"
        defaultPaused
        labels={{
          pause: "pausa",
          resume: "continuar",
          paused: "En pausa",
          playing: "Activo",
          pauseHint: "Pausar cambios",
          resumeHint: "Reanudar cambios",
        }}
        items={[<Text key="a">A</Text>, <Text key="b">B</Text>]}
      />
    </Theme>,
  );
  const button = screen.getByRole("button", { name: "Madrid" });
  expect(button).toHaveAccessibilityValue({ text: "En pausa" });
  expect(screen.getByText(/continuar/)).toBeTruthy();
  await fireEvent.press(button);
  expect(
    screen.getByRole("button", { name: "Madrid" }),
  ).toHaveAccessibilityValue({ text: "Activo" });
});

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);
test("the Start board opens the native People screen and returns", async () => {
  await render(<App />);
  await fireEvent.press(
    await screen.findByRole("button", { name: "Open people" }),
  );
  expect(screen.getByRole("header", { name: "people" })).toBeTruthy();
  await fireEvent.press(screen.getByRole("button", { name: "Back to Start" }));
  expect(screen.getByRole("button", { name: "Open photos" })).toBeTruthy();
});
test("edits can be undone and saved to the next session", async () => {
  await render(<App />);
  await fireEvent.press(
    await screen.findByRole("button", { name: "Edit tiles" }),
  );
  await fireEvent.press(screen.getByRole("button", { name: "Unpin" }));
  expect(screen.queryByRole("button", { name: "people" })).toBeNull();
  await fireEvent.press(screen.getByRole("button", { name: "Undo" }));
  expect(screen.getByRole("button", { name: "people" })).toBeTruthy();
  await fireEvent.press(screen.getByRole("button", { name: "Redo" }));
  expect(screen.queryByRole("button", { name: "people" })).toBeNull();
  await fireEvent.press(screen.getByRole("button", { name: "Undo" }));
  await fireEvent.press(screen.getByRole("button", { name: "Done" }));
  await fireEvent.press(screen.getByRole("button", { name: "Pin tiles" }));
  await fireEvent.press(screen.getByText("＋ My day"));
  await screen.unmount();
  await render(<App />);
  expect(
    await screen.findByRole("button", { name: "Open My day" }),
  ).toBeTruthy();
});

test("the default six-column layout matches the web launcher", () => {
  expect(placeTiles(defaultLayout, 6)).toEqual([
    "people people photos photos photos photos",
    "people people photos photos photos photos",
    "motion music music music music theme",
    "buttons music music music music accessibility",
    "docs docs docs docs components components",
    "docs docs docs docs components components",
    "examples examples phone phone phone phone",
    "examples examples phone phone phone phone",
  ]);
});

test("opening a detail hides the Start tiles and returns to the same mounted board", async () => {
  await render(<App />);
  const tile = await screen.findByRole("button", { name: "Open people" });
  await fireEvent.press(tile);
  expect(screen.queryByRole("button", { name: "Open people" })).toBeNull();
  expect(
    screen.getByRole("button", {
      name: "Open people",
      includeHiddenElements: true,
    }) === tile,
  ).toBe(true);
  await fireEvent.press(screen.getByRole("button", { name: "Back to Start" }));
  expect(screen.getByRole("button", { name: "Open people" }) === tile).toBe(
    true,
  );
});

test("turnstile exits mirror the entrance so the page stays visible until the handoff", async () => {
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(false);
  const timing = jest.spyOn(Animated, "timing");
  const view = (show: boolean) => (
    <Theme>
      <Transition show={show}>
        <Text>page</Text>
      </Transition>
    </Theme>
  );
  await render(view(false));
  await screen.rerender(view(true));
  const enter = timing.mock.calls.at(-1)![1].easing!;
  await screen.rerender(view(false));
  const exit = timing.mock.calls.at(-1)![1].easing!;
  expect(enter(0.5)).toBeGreaterThan(0.5);
  for (const fraction of [0.25, 0.5, 0.75]) {
    expect(exit(fraction)).toBeCloseTo(1 - enter(1 - fraction), 3);
  }
});

test("a board exit reuses the existing native tile animation tracks", async () => {
  const interpolate = jest.spyOn(Animated.Value.prototype, "interpolate");
  const view = (show: boolean) => (
    <TileBoard
      width={360}
      layout={defaultLayout}
      show={show}
      renderTile={(item) => <Text>{item.id}</Text>}
    />
  );
  await render(view(true));
  expect(interpolate).toHaveBeenCalled();
  interpolate.mockClear();
  await screen.rerender(view(false));
  expect(interpolate).not.toHaveBeenCalled();
  expect(
    screen.queryByText("people", { includeHiddenElements: true }),
  ).toBeNull();
});

test("pausing artwork on the back face keeps that photo in place", async () => {
  // Jest has no native frame clock. Drive the real interpolation with fake timers.
  const timing = Animated.timing;
  jest
    .spyOn(Animated, "timing")
    .mockImplementation((value, config) =>
      timing(value, { ...config, useNativeDriver: false }),
    );
  jest.useFakeTimers();
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(false);
  let activate!: (value: "active") => void;
  jest.spyOn(AppState, "addEventListener").mockImplementation((_, listener) => {
    activate = listener;
    return { remove: jest.fn() };
  });
  const view = (paused: boolean) => (
    <Theme>
      <FlipArtwork
        paused={paused}
        duration={4000}
        front={<Text>front</Text>}
        back={<Text>back</Text>}
      />
    </Theme>
  );
  await render(view(false));
  await act(async () => activate("active"));
  const back = () =>
    screen.getByText("back", { includeHiddenElements: true }).parent!;
  const facingCamera = {
    transform: [{ perspective: 700 }, { rotateX: "0deg" }],
  };
  await act(async () => {
    jest.advanceTimersByTime(1800);
  });
  expect(back()).toHaveStyle(facingCamera);
  await screen.rerender(view(true));
  await act(async () => {
    jest.advanceTimersByTime(4000);
  });
  expect(back()).toHaveStyle(facingCamera);
});

test("Start holds an app until the tile completes and waits for the outgoing page on Back", async () => {
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(false);
  const layout = [{ id: "a", span: { columns: 1, rows: 1 } }];
  const view = (value: string | null) => (
    <Theme>
      <TileHub
        width={400}
        mode="start"
        layout={layout}
        value={value}
        onValueChange={() => {}}
        renderTile={() => <Text>launch</Text>}
        renderDetail={() => <Text>destination</Text>}
      />
    </Theme>
  );
  await render(view(null));
  const completions = new Map<number, () => void>();
  const timing = jest
    .spyOn(Animated, "timing")
    .mockImplementation((_, config) => ({
      start: (done) => {
        completions.set(config.duration!, () => done?.({ finished: true }));
      },
      stop: jest.fn(),
      reset: jest.fn(),
    }));
  await screen.rerender(view("a"));
  expect(
    screen.queryByText("destination", { includeHiddenElements: true }),
  ).toBeNull();
  expect(completions.has(303)).toBe(true);
  await act(async () => completions.get(303)!());
  expect(screen.getByText("destination")).toBeTruthy();
  expect(timing.mock.calls.at(-1)![1]).toMatchObject({
    duration: 180,
    useNativeDriver: true,
  });
  await act(async () => completions.get(180)!());
  await screen.rerender(view(null));
  expect(completions.has(130)).toBe(true);
  expect(screen.queryByText("launch")).toBeNull();
  await act(async () => completions.get(130)!());
  expect(screen.getByText("launch")).toBeTruthy();
  expect(completions.has(453.7)).toBe(true);
});

test("layout history handles batched edits, empty boards and redo branches", async () => {
  const small = { columns: 1, rows: 1 };
  const wide = { columns: 2, rows: 1 };
  const tiles = [
    { id: "a", sizes: [small, wide] },
    { id: "b", sizes: [wide] },
  ];
  const initialLayout = [{ id: "a", span: small }];
  const changed = jest.fn();
  const { result } = await renderHook(() =>
    useTileLayout({
      tiles,
      initialLayout,
      resetLayout: [{ id: "b", span: wide }],
      onLayoutChange: changed,
    }),
  );
  await act(async () => {
    result.current.edit({ type: "unpin", id: "a" });
    result.current.edit({ type: "pin", id: "b" });
    result.current.undo();
  });
  expect(result.current.layout).toEqual([]);
  expect(changed).toHaveBeenCalledTimes(3);
  await act(async () => {
    result.current.edit({ type: "pin", id: "unknown" });
    result.current.edit({ type: "unpin", id: "b" });
  });
  expect(result.current.canRedo).toBe(true);
  expect(changed).toHaveBeenCalledTimes(3);
  await act(async () => {
    result.current.redo();
  });
  expect(result.current.layout).toEqual([{ id: "b", span: wide }]);
  await act(async () => {
    result.current.undo();
    result.current.undo();
    result.current.edit({ type: "resize", id: "a", span: wide });
  });
  expect(result.current.layout).toEqual([{ id: "a", span: wide }]);
  expect(result.current.canRedo).toBe(false);
  await act(async () => {
    result.current.reset();
    result.current.reset();
    result.current.undo();
  });
  expect(result.current.layout).toEqual([{ id: "a", span: wide }]);
  expect(changed).toHaveBeenLastCalledWith([{ id: "a", span: wide }]);
});

function hub(
  value: string | null,
  change: (value: string | null) => void,
  empty = false,
) {
  return (
    <Theme>
      <TileHub
        width={320}
        value={value}
        onValueChange={change}
        layout={empty ? [] : defaultLayout.slice(0, 1)}
        empty={<Text>no pins</Text>}
        renderTile={(item, _, { open }) => (
          <Button label={item.id} onPress={open} />
        )}
        renderDetail={(id, { back }) => (
          <Button label={"back from " + id} onPress={back} />
        )}
      />
    </Theme>
  );
}

test("hub delegates selection and handles deep links, replacement and an empty return", async () => {
  const change = jest.fn();
  await render(hub(null, change));
  await fireEvent.press(screen.getByRole("button", { name: "people" }));
  expect(change).toHaveBeenCalledWith("people");
  expect(screen.queryByText("back from people")).toBeNull();
  await screen.rerender(hub("people", change));
  expect(screen.queryByRole("button", { name: "people" })).toBeNull();
  await screen.rerender(hub("photos", change, true));
  await fireEvent.press(
    screen.getByRole("button", { name: "back from photos" }),
  );
  expect(change).toHaveBeenLastCalledWith(null);
  await screen.rerender(hub(null, change, true));
  expect(screen.getByText("no pins")).toBeTruthy();
  await screen.unmount();
  await render(hub("music", change, true));
  expect(screen.getByRole("button", { name: "back from music" })).toBeTruthy();
});

test("Back during a board exit cannot expose a cancelled detail", async () => {
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(false);
  const ends: Array<(result: { finished: boolean }) => void> = [];
  jest.spyOn(Animated, "timing").mockImplementation(() => ({
    start: (callback) => {
      if (callback) ends.push(callback);
    },
    stop: jest.fn(),
    reset: jest.fn(),
  }));
  const change = jest.fn();
  await render(hub(null, change));
  await screen.rerender(hub("people", change));
  expect(screen.queryByRole("button", { name: "people" })).toBeNull();
  expect(screen.queryByRole("button", { name: "back from people" })).toBeNull();
  const pending = ends.splice(0);
  expect(pending.length).toBeGreaterThan(0);
  await screen.rerender(hub(null, change));
  await act(async () => pending.forEach((end) => end({ finished: true })));
  expect(screen.getByRole("button", { name: "people" })).toBeTruthy();
  expect(
    screen.queryByText("back from people", { includeHiddenElements: true }),
  ).toBeNull();
});
const mockPlayer = { play: jest.fn(), pause: jest.fn(), loop: false };
jest.mock("expo-audio", () => ({
  useAudioPlayer: () => mockPlayer,
  useAudioPlayerStatus: () => ({ isLoaded: true, playing: false }),
}));

test("Airwaves opens a station, plays on request and returns to the saved count", async () => {
  mockPlayer.play.mockClear();
  mockPlayer.pause.mockClear();
  await render(<App />);
  const tap = async (name: string) =>
    fireEvent.press(await screen.findByRole("button", { name }));
  await tap("Open examples");
  await tap("Airwaves");
  await tap("cedar rain");
  expect(mockPlayer.play).not.toHaveBeenCalled();
  await tap("Save cedar rain");
  await tap("Play cedar rain");
  expect(mockPlayer.play).toHaveBeenCalledTimes(1);
  mockPlayer.pause.mockClear();
  await tap("Back to stations");
  expect(mockPlayer.pause).toHaveBeenCalled();
  expect(screen.getByText("1 saved")).toBeTruthy();
  await tap("cedar rain");
  expect(
    screen.getByRole("button", { name: "Remove cedar rain from saved" }),
  ).toBeTruthy();
  await tap("Back to stations");
  await tap("Back to Start");
  expect(screen.getByRole("button", { name: "Open examples" })).toBeTruthy();
});

test("Airwaves can be pinned and opened without the browser", async () => {
  await render(<App />);
  await fireEvent.press(
    await screen.findByRole("button", { name: "Pin tiles" }),
  );
  await fireEvent.press(screen.getByText("＋ Airwaves"));
  await fireEvent.press(screen.getByRole("button", { name: "Done" }));
  await fireEvent.press(screen.getByRole("button", { name: "Open Airwaves" }));
  expect(screen.getByRole("button", { name: "night train" })).toBeTruthy();
});

test("Phone 8.1 switches between history, keypad and speed dial without placing calls", async () => {
  await render(<App />);
  const tap = async (name: string) =>
    fireEvent.press(await screen.findByRole("button", { name }));
  await tap("Open examples");
  await tap("Phone 8.1");
  expect(
    screen.getByRole("tab", { name: "history", selected: true }),
  ).toBeTruthy();
  await tap("Keypad");
  for (const digit of ["9", "6", "0", "0"]) await tap(digit);
  expect(screen.getByText("9600")).toBeTruthy();
  await tap("Delete digit");
  expect(screen.getByText("960")).toBeTruthy();
  await tap("Close keypad");
  await fireEvent.press(screen.getByRole("tab", { name: "speed dial" }));
  await tap("Add contact");
  await tap("Mira Patel");
  expect(screen.getByRole("button", { name: "Mira Patel" })).toBeTruthy();
  await fireEvent.press(screen.getByRole("tab", { name: "history" }));
  await tap("Back to Start");
  expect(screen.getByRole("button", { name: "Open examples" })).toBeTruthy();
});

test("phone pivot leads with the active heading and keeps the next one reachable", async () => {
  await render(
    <Pivot
      variant="phone"
      items={[
        { id: "a", label: "history", children: <Text>calls</Text> },
        { id: "b", label: "speed dial", children: <Text>contacts</Text> },
      ]}
    />,
  );
  await fireEvent.press(screen.getByRole("tab", { name: "speed dial" }));
  expect(screen.getAllByRole("tab")[0]).toHaveAccessibleName("speed dial");
  expect(screen.queryByText("calls")).toBeNull();
  await fireEvent.press(screen.getByRole("tab", { name: "history" }));
  expect(screen.getByText("calls")).toBeTruthy();
});

test("phone launch keeps the selected tile facing forward after its neighbors turn away", async () => {
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(false);
  let advance!: (t: number) => void;
  jest.spyOn(Animated, "timing").mockImplementation((value) => ({
    start: () => {
      advance = (t) => (value as Animated.Value).setValue(t);
    },
    stop: jest.fn(),
    reset: jest.fn(),
  }));
  const layout = defaultLayout.slice(0, 3);
  const board = (show: boolean) => (
    <Theme>
      <TileBoard
        width={360}
        show={show}
        layout={layout}
        launchTile="photos"
        renderTile={({ id }) => <Text>{id}</Text>}
      />
    </Theme>
  );
  await render(board(true));
  await screen.rerender(board(false));
  await act(async () => advance(0.28));
  const face = (id: string) =>
    screen.getByText(id, { includeHiddenElements: true }).parent!;
  expect(face("photos")).toHaveStyle({ opacity: 1 });
  expect(face("people")).toHaveStyle({ opacity: 0 });
  expect(face("motion")).toHaveStyle({ opacity: 0 });
});

test.each([false, true])(
  "hub hands off if the empty state changes mid-exit (empty=%s)",
  async (empty) => {
    jest
      .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
      .mockResolvedValue(false);
    const ends: Array<(result: { finished: boolean }) => void> = [];
    jest.spyOn(Animated, "timing").mockImplementation(() => ({
      start: (callback) => {
        if (callback) ends.push(callback);
      },
      stop: jest.fn(),
      reset: jest.fn(),
    }));
    const change = jest.fn();
    await render(hub(null, change, empty));
    await screen.rerender(hub("people", change, empty));
    await screen.rerender(hub("people", change, !empty));
    await act(async () => ends.forEach((end) => end({ finished: true })));
    expect(
      screen.getByRole("button", { name: "back from people" }),
    ).toBeTruthy();
  },
);

test("late keypad dismissal cannot hide a reopened keypad", async () => {
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(false);
  const closed: Array<(result: { finished: boolean }) => void> = [];
  jest.spyOn(Animated, "timing").mockImplementation((_, config) => ({
    start: (callback) => {
      if (callback && config.toValue === 0) closed.push(callback);
    },
    stop: jest.fn(),
    reset: jest.fn(),
  }));
  await render(
    <Theme>
      <Phone81 width={350} home={jest.fn()} />
    </Theme>,
  );
  const press = async (name: string) =>
    fireEvent.press(screen.getByRole("button", { name }));
  await press("Keypad");
  await press("Close keypad");
  await press("Keypad");
  expect(closed.length).toBeGreaterThan(0);
  await act(async () => closed.forEach((end) => end({ finished: true })));
  expect(screen.getByRole("button", { name: "Close keypad" })).toBeTruthy();
});

test("phone pivot retains the departing content but immediately hides it from accessibility", async () => {
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(false);
  let finish!: (result: { finished: boolean }) => void;
  jest.spyOn(Animated, "timing").mockImplementation(() => ({
    start: (callback) => {
      if (callback) finish = callback;
    },
    stop: jest.fn(),
    reset: jest.fn(),
  }));
  await render(
    <Theme>
      <Pivot
        variant="phone"
        items={[
          { id: "a", label: "history", children: <Text>calls</Text> },
          { id: "b", label: "speed dial", children: <Text>contacts</Text> },
        ]}
      />
    </Theme>,
  );
  await fireEvent.press(screen.getByRole("tab", { name: "speed dial" }));
  expect(screen.queryByText("calls")).toBeNull();
  expect(
    screen.getByText("calls", { includeHiddenElements: true }),
  ).toBeTruthy();
  await act(async () => finish({ finished: true }));
  expect(
    screen.queryByText("calls", { includeHiddenElements: true }),
  ).toBeNull();
});

test("a narrow station list transfers scroll on opening and returning, and suspends audio in background", async () => {
  const handoff = jest.fn();
  const listeners = jest.spyOn(AppState, "addEventListener");
  await render(<Airwaves home={jest.fn()} width={270} onHandoff={handoff} />);
  await fireEvent.press(
    await screen.findByRole("button", { name: "night train" }),
  );
  expect(handoff).toHaveBeenCalledWith("train");
  await fireEvent.press(
    screen.getByRole("button", { name: "Play night train" }),
  );
  mockPlayer.pause.mockClear();
  await act(async () => listeners.mock.calls.at(-1)![1]("background"));
  expect(mockPlayer.pause).toHaveBeenCalledTimes(1);
  await fireEvent.press(
    screen.getByRole("button", { name: "Back to stations" }),
  );
  expect(handoff).toHaveBeenLastCalledWith(null);
});

test("a simulated call stays in local history and can reopen the keypad", async () => {
  await render(
    <Theme>
      <Phone81 width={350} home={jest.fn()} />
    </Theme>,
  );
  const press = async (name: string) =>
    fireEvent.press(screen.getByRole("button", { name }));
  await press("Keypad");
  expect(screen.getByRole("button", { name: "Simulate call" })).toBeDisabled();
  await press("9");
  await press("6");
  await press("Simulate call");
  await press("96");
  expect(screen.getByText("96")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Close keypad" })).toBeTruthy();
});

test("the first phone heading moves on page arrival, before the body and before any swipe", async () => {
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(false);
  let advance!: (t: number) => void;
  jest.spyOn(Animated, "timing").mockImplementation((v, options) => ({
    start: () => {
      if (options.toValue === 1 && options.delay)
        advance = (t) => (v as Animated.Value).setValue(t);
    },
    stop: jest.fn(),
    reset: jest.fn(),
  }));
  const view = (value: string | null) => (
    <Theme>
      <TileHub
        width={360}
        layout={defaultLayout}
        value={value}
        onValueChange={jest.fn()}
        renderTile={() => null}
        renderDetail={() => (
          <Pivot
            variant="phone"
            items={[
              { id: "a", label: "history", children: <Text>no calls</Text> },
            ]}
          />
        )}
      />
    </Theme>
  );
  await render(view(null));
  await screen.rerender(view("phone"));
  const heading = () =>
    screen.getByRole("tab", { name: "history", includeHiddenElements: true })
      .parent!;
  const body = () =>
    screen.getByText("no calls", { includeHiddenElements: true }).parent!
      .parent!;
  await act(async () => advance(0.3));
  expect(heading()).toHaveStyle({ opacity: 1 });
  expect(body()).toHaveStyle({ opacity: 0 });
  await act(async () => advance(1));
  expect(body()).toHaveStyle({ opacity: 1 });
});

test("a matching Start title pivots in at the destination and honors reduced motion", async () => {
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(false);
  let advance!: (t: number) => void;
  jest.spyOn(Animated, "timing").mockImplementation((v, options) => ({
    start: () => {
      if (options.toValue === 1 && options.delay)
        advance = (t) => (v as Animated.Value).setValue(t);
    },
    stop: jest.fn(),
    reset: jest.fn(),
  }));
  const view = (value: string | null, reduceMotion = false) => (
    <Theme reduceMotion={reduceMotion}>
      <TileHub
        width={360}
        value={value}
        onValueChange={jest.fn()}
        layout={defaultLayout}
        renderTile={(item) => <ContinuumTitle>{item.id}</ContinuumTitle>}
        renderDetail={() => (
          <ContinuumTitle accessibilityRole="header">people</ContinuumTitle>
        )}
      />
    </Theme>
  );
  await render(view(null));
  await screen.rerender(view("people"));
  const title = () =>
    screen.getByRole("header", { name: "people", includeHiddenElements: true });
  const pose = () => StyleSheet.flatten(title().props.style).transform;
  await act(async () => advance(0.3));
  expect(title()).toHaveStyle({ opacity: 1 });
  expect(pose()).toContainEqual({ rotateY: "26deg" });
  expect(pose()).toContainEqual({ translateX: 36 });
  await act(async () => advance(0.41));
  expect(pose()).toContainEqual({ translateX: 9 });
  await screen.rerender(view("people", true));
  expect(screen.getByRole("header", { name: "people" })).toBeTruthy();
  expect(pose()).toContainEqual({ rotateY: "0deg" });
  expect(pose()).toContainEqual({ translateX: 0 });
  await screen.rerender(view(null, true));
  expect(
    screen.queryByRole("header", { includeHiddenElements: true }),
  ).toBeNull();
});

test("Tile and PageHeader share one visible label, restore it on arrival and reverse on Back", async () => {
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(false);
  let leaveBoard!: () => void;
  let arrive!: () => void;
  jest.spyOn(Animated, "timing").mockImplementation((value, options) => ({
    start: (done) => {
      if (options.toValue === 0) {
        leaveBoard = () => {
          (value as Animated.Value).setValue(0);
          done?.({ finished: true });
        };
      }
      if (options.toValue === 1 && options.delay) {
        arrive = () => {
          (value as Animated.Value).setValue(1);
          done?.({ finished: true });
        };
      }
    },
    stop: jest.fn(),
    reset: jest.fn(),
  }));
  const measure = NativeText.prototype.measureLayout as jest.Mock;
  const layout = () =>
    measure
      .mockImplementationOnce((_, measured) => measured(16, 180, 75, 18))
      .mockImplementationOnce((_, measured) => measured(24, 12, 165, 60));
  const view = (value: string | null, reduceMotion = false) => (
    <Theme reduceMotion={reduceMotion}>
      <TileHub
        titleTransition="continuum"
        width={360}
        value={value}
        onValueChange={jest.fn()}
        layout={defaultLayout}
        renderTile={({ id }) => <Tile label={id} />}
        renderDetail={(id) => <PageHeader heading={id} />}
      />
    </Theme>
  );
  const labels = () =>
    screen.getAllByText("people", { includeHiddenElements: true });
  const checkFlight = () => {
    const copies = labels();
    expect(copies).toHaveLength(3);
    expect(copies[0]).toHaveStyle({ color: "transparent" });
    expect(copies[1]).toHaveStyle({ color: "transparent" });
    expect(copies[2]).not.toHaveStyle({ color: "transparent" });
    expect(copies[2].parent?.props.accessibilityElementsHidden).toBe(true);
  };
  await render(view(null));
  layout();
  await screen.rerender(view("people"));
  checkFlight();
  await act(async () => leaveBoard());
  checkFlight();
  await act(async () => arrive());
  expect(labels()).toHaveLength(2);
  expect(labels()[1]).not.toHaveStyle({ color: "transparent" });
  layout();
  await screen.rerender(view(null));
  checkFlight();
  await screen.rerender(view(null, true));
  expect(labels()).toHaveLength(1);
  expect(labels()[0]).not.toHaveStyle({ color: "transparent" });
});

test("a nested detail title drops through the top edge and leaves below it on Back", async () => {
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(false);
  let finishBoard!: () => void;
  let finishPage!: () => void;
  let advance!: (value: number) => void;
  jest.spyOn(Animated, "timing").mockImplementation((value, options) => ({
    start: (done) => {
      const set = (v: number) => (value as Animated.Value).setValue(v);
      const finish = () => {
        set(Number(options.toValue));
        done?.({ finished: true });
      };
      if (options.duration === 300) {
        advance = set;
        finishPage = finish;
      } else finishBoard = finish;
    },
    stop: jest.fn(),
    reset: jest.fn(),
  }));
  const view = (value: string | null) => (
    <Theme>
      <TileHub
        titleTransition="drop"
        width={360}
        value={value}
        onValueChange={jest.fn()}
        layout={defaultLayout}
        renderTile={() => null}
        renderDetail={() => <PageHeader heading="cedar rain" />}
      />
    </Theme>
  );
  const y = () =>
    StyleSheet.flatten(
      screen.getByText("cedar rain", { includeHiddenElements: true }).props
        .style,
    ).transform[0].translateY;
  await render(view(null));
  await screen.rerender(view("people"));
  await act(async () => advance(0.5));
  expect(y()).toBeLessThan(0);
  await act(async () => finishBoard());
  await act(async () => finishPage());
  expect(y()).toBe(0);
  await screen.rerender(view(null));
  await act(async () => advance(0.5));
  expect(y()).toBeGreaterThan(0);
});

const swipeItems = [
  { id: "a", label: "history", children: <Text>calls</Text> },
  { id: "b", label: "speed dial", children: <Text>contacts</Text> },
  { id: "c", label: "voicemail", children: <Text>messages</Text> },
];

async function phoneDrag(controlled = false, reduced = false) {
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(reduced);
  const responder = jest.spyOn(PanResponder, "create");
  const change = jest.fn();
  const view = (value?: string, reduceMotion = false) => (
    <Theme reduceMotion={reduceMotion}>
      <Pivot
        variant="phone"
        items={swipeItems}
        value={value}
        onValueChange={change}
      />
    </Theme>
  );
  await render(view(controlled ? "a" : undefined));
  const tab = (name: string) => screen.getByRole("tab", { name });
  const row = () => tab("history").parent!;
  await act(async () => {
    row().parent!.props.onLayout({ nativeEvent: { layout: { width: 320 } } });
    tab("history").props.onLayout({
      nativeEvent: { layout: { width: 148, height: 60 } },
    });
  });
  const handlers = responder.mock.calls.at(-1)![0];
  const event = {} as GestureResponderEvent;
  const gesture = (dx: number, dy = 0, vx = 0) =>
    ({ dx, dy, vx, numberActiveTouches: 1 }) as PanResponderGestureState;
  const offset = (name: string) =>
    StyleSheet.flatten(
      screen.getByText(name, { includeHiddenElements: true }).parent!.props
        .style,
    ).transform[0].translateX;
  const x = () =>
    StyleSheet.flatten(row().props.style).transform.at(-1).translateX;
  return {
    change,
    offset,
    tab,
    x,
    view,
    wants: (dx: number, dy: number) =>
      handlers.onMoveShouldSetPanResponder!(event, gesture(dx, dy)),
    begin: () =>
      act(async () => {
        handlers.onPanResponderGrant?.(event, gesture(0));
      }),
    move: (dx: number) =>
      act(async () => {
        handlers.onPanResponderMove?.(event, gesture(dx));
      }),
    end: (dx: number, vx = 0) =>
      act(async () => {
        handlers.onPanResponderRelease?.(event, gesture(dx, 0, vx));
      }),
    cancel: () =>
      act(async () => {
        handlers.onPanResponderTerminate?.(event, gesture(0));
      }),
  };
}

test("phone drag tracks the finger, keeps previews inert and commits once", async () => {
  const d = await phoneDrag();
  expect(d.wants(-40, 80)).toBe(false);
  expect(d.wants(-40, 6)).toBe(true);
  await d.begin();
  await d.move(-80);
  expect(d.offset("calls")).toBeCloseTo(-80);
  expect(d.offset("contacts")).toBeCloseTo(240);
  expect(
    StyleSheet.flatten(
      screen.getByText("contacts", { includeHiddenElements: true }).parent!
        .props.style,
    ).opacity,
  ).toBeLessThan(0.5);
  expect(screen.queryByText("contacts")).toBeNull();
  expect(d.change).not.toHaveBeenCalled();
  const first = d.x();
  await d.move(-160);
  expect(d.x() - first).toBeCloseTo(-40);
  expect(d.offset("calls")).toBeCloseTo(-160);
  await d.end(-160);
  expect(d.change).toHaveBeenCalledTimes(1);
  expect(d.change).toHaveBeenCalledWith("b");
  expect(
    screen.getByRole("tab", { name: "speed dial", selected: true }),
  ).toBeTruthy();
});

test("phone drag reverses through zero and cancellation restores the active page", async () => {
  const d = await phoneDrag();
  await d.begin();
  await d.move(-90);
  await d.move(65);
  expect(d.offset("messages")).toBeCloseTo(-255);
  expect(d.offset("calls")).toBeCloseTo(65);
  expect(
    screen.queryByText("contacts", { includeHiddenElements: true }),
  ).toBeNull();
  await d.cancel();
  expect(d.change).not.toHaveBeenCalled();
  await screen.rerender(d.view(undefined, true));
  expect(d.offset("calls")).toBe(0);
  expect(
    screen.queryByText("messages", { includeHiddenElements: true }),
  ).toBeNull();
});

test("a short flick can request the previous phone page while the host retains selection", async () => {
  const d = await phoneDrag(true);
  await d.begin();
  await d.move(30);
  await d.end(30, 0.8);
  expect(d.change).toHaveBeenCalledWith("c");
  expect(screen.getByText("calls")).toBeTruthy();
  expect(screen.queryByText("messages")).toBeNull();
  await screen.rerender(d.view("a", true));
  expect(d.offset("calls")).toBe(0);
});

test("reduced motion keeps a phone swipe still until release and ignores short drags", async () => {
  const d = await phoneDrag(false, true);
  await d.begin();
  await d.move(-30);
  await d.end(-30);
  expect(d.change).not.toHaveBeenCalled();
  await d.begin();
  await d.move(-100);
  expect(d.offset("calls")).toBe(0);
  await d.end(-100);
  expect(screen.getByText("contacts")).toBeTruthy();
  expect(
    screen.queryByText("calls", { includeHiddenElements: true }),
  ).toBeNull();
});

test("a reverse swipe settles the new tab at zero translation before removing the preview", async () => {
  const d = await phoneDrag();
  let settle!: () => void;
  jest.spyOn(Animated, "timing").mockImplementation((value, options) => ({
    start: () => {
      settle = () =>
        (value as Animated.Value).setValue(Number(options.toValue));
    },
    stop: jest.fn(),
    reset: jest.fn(),
  }));
  await d.begin();
  await d.move(160);
  await d.end(160);
  expect(d.change).toHaveBeenCalledWith("c");
  expect(d.offset("messages")).toBeCloseTo(-160);
  await act(async () => settle());
  expect(d.offset("messages")).toBeCloseTo(0);
  expect(d.x()).toBeCloseTo(0);
});

async function openMessaging() {
  await render(<App />);
  await fireEvent.press(
    await screen.findByRole("button", { name: "Open examples" }),
  );
  await fireEvent.press(screen.getByRole("button", { name: "Messaging" }));
}
const thread = () =>
  screen.getByRole("button", { name: "Open Windows Phone thread" });

test("Messaging opens the read-only conversation and Back restores its thread before Start", async () => {
  await openMessaging();
  expect(screen.getByRole("header", { name: "threads" })).toBeTruthy();
  await fireEvent.press(thread());
  expect(screen.getByRole("header", { name: "WINDOWS PHONE" })).toBeTruthy();
  expect(screen.getByText("Read-only message")).toBeTruthy();
  expect(screen.queryByRole("header", { name: "threads" })).toBeNull();
  await fireEvent.press(
    screen.getByRole("button", { name: "Back to threads" }),
  );
  expect(thread()).toBeTruthy();
  expect(screen.queryByText("Read-only message")).toBeNull();
  await fireEvent.press(screen.getByRole("button", { name: "Back to Start" }));
  expect(screen.getByRole("button", { name: "Open examples" })).toBeTruthy();
});

test("Messaging can be pinned and Android Back closes the conversation first", async () => {
  const back = jest.spyOn(BackHandler, "addEventListener");
  await render(<App />);
  await fireEvent.press(
    await screen.findByRole("button", { name: "Pin tiles" }),
  );
  await fireEvent.press(screen.getByText("＋ Messaging"));
  await fireEvent.press(screen.getByRole("button", { name: "Done" }));
  await fireEvent.press(screen.getByRole("button", { name: "Open Messaging" }));
  await fireEvent.press(thread());
  await act(async () => {
    expect(
      back.mock.calls.at(-1)![1]({ type: "hardwareBackPress", timeStamp: 0 }),
    ).toBe(true);
  });
  expect(thread()).toBeTruthy();
  expect(screen.queryByText("Read-only message")).toBeNull();
});

test("list-detail keeps the selected name, leads with content and drops the page on Back", async () => {
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(false);
  let advance!: (ms: number) => void;
  let finish!: () => void;
  const timing = jest
    .spyOn(Animated, "timing")
    .mockImplementation((value, options) => ({
      start(done) {
        advance = (ms) => {
          const position = ms / options.duration!;
          (value as Animated.Value).setValue(
            options.toValue === 1 ? position : 1 - position,
          );
        };
        finish = () => {
          advance(options.duration!);
          done?.({ finished: true });
        };
      },
      stop: jest.fn(),
      reset: jest.fn(),
    }));
  const { result, rerender } = await renderHook(
    (open: boolean) => useListDetailMotion({ open, width: 210 }),
    {
      initialProps: false,
      wrapper: ({ children }) => <Theme>{children}</Theme>,
    },
  );
  const read = (node: unknown) =>
    (node as { __getValue(): number }).__getValue();
  await rerender(true);
  expect(timing.mock.calls.at(-1)![1].useNativeDriver).toBe(true);
  advance(67);
  expect(read(result.current.list.opacity)).toBeLessThan(0.2);
  expect(read(result.current.selected.opacity)).toBe(1);
  advance(190);
  expect(read(result.current.selected.opacity)).toBe(0);
  expect(read(result.current.detail.opacity)).toBe(0);
  advance(350);
  expect(read(result.current.detail.opacity)).toBe(1);
  expect(read(result.current.detailTitle.opacity)).toBe(0);
  advance(451);
  expect(
    read(result.current.detailActions.transform[0].translateY),
  ).toBeCloseTo(-4);
  await act(async () => finish());
  await rerender(false);
  advance(150);
  const drop = result.current.detail.transform[0];
  expect("translateY" in drop && read(drop.translateY)).toBeCloseTo(39);
  advance(300);
  expect(read(result.current.selected.opacity)).toBeGreaterThan(0.8);
  expect(
    read(result.current.listActions.transform[0].translateY),
  ).toBeGreaterThan(15);
  advance(484);
  expect(read(result.current.listActions.transform[0].translateY)).toBeCloseTo(
    -5,
  );
  await act(async () => finish());
  expect(read(result.current.list.opacity)).toBe(1);
  expect(read(result.current.detail.opacity)).toBe(0);
});

test("list-detail preserves the visible frame on interruption and settles with reduced motion", async () => {
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(false);
  let driver!: Animated.Value;
  const stop = jest.fn();
  const timing = jest.spyOn(Animated, "timing").mockImplementation((value) => ({
    start() {
      driver = value as Animated.Value;
    },
    stop,
    reset: jest.fn(),
  }));
  let reduced = false;
  const { result, rerender } = await renderHook(
    (open: boolean) => useListDetailMotion({ open, width: 420 }),
    {
      initialProps: false,
      wrapper: ({ children }) => (
        <Theme reduceMotion={reduced}>{children}</Theme>
      ),
    },
  );
  const sample = () =>
    (
      result.current.selected.opacity as unknown as { __getValue(): number }
    ).__getValue();
  await rerender(true);
  driver.setValue(97 / timing.mock.calls[0][1].duration!);
  expect(sample()).toBeCloseTo(0.5);
  await rerender(false);
  expect(stop).toHaveBeenCalledTimes(1);
  expect(sample()).toBeCloseTo(0.5);
  reduced = true;
  await rerender(true);
  expect(sample()).toBe(0);
  await rerender(false);
  expect(sample()).toBe(1);
  expect(timing).toHaveBeenCalledTimes(2);
});

test("People hub opens more than one profile and returns to contacts before Start", async () => {
  const back = jest.spyOn(BackHandler, "addEventListener");
  await render(<App />);
  const press = async (name: string) =>
    fireEvent.press(await screen.findByRole("button", { name }));
  await press("Open people");
  await press("Open Casey Morgan");
  expect(screen.getByRole("header", { name: "Casey Morgan" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Open Chris Lee" })).toBeNull();
  await press("Back to contacts");
  await press("Open Chris Lee");
  expect(screen.getByRole("header", { name: "Chris Lee" })).toBeTruthy();
  await act(async () => {
    expect(
      back.mock.calls.at(-1)![1]({ type: "hardwareBackPress", timeStamp: 0 }),
    ).toBe(true);
  });
  expect(
    screen.getByRole("button", { name: "Open Casey Morgan" }),
  ).toBeTruthy();
  await press("Back to Start");
  expect(screen.getByRole("button", { name: "Open photos" })).toBeTruthy();
});

test("ListDetail inherits navigation, respects controlled selection and removes a missing detail", async () => {
  const change = jest.fn();
  const items = [
    { id: "a", name: "Alpine" },
    { id: "b", name: "Beach" },
  ];
  const view = (value: string | null, rows = items) => (
    <Theme reduceMotion>
      <ListDetail
        width={320}
        items={rows}
        value={value}
        onValueChange={change}
        renderRow={(item) => ({
          label: <Text>{item.name}</Text>,
          accessibilityLabel: item.name,
        })}
        renderDetail={(item, back) => ({
          title: <Text>{item.name} details</Text>,
          body: <Button label="Return" onPress={back} />,
        })}
      />
    </Theme>
  );
  await render(view(null));
  await fireEvent.press(screen.getByRole("button", { name: "Beach" }));
  expect(change).toHaveBeenCalledWith("b");
  expect(screen.queryByText("Beach details")).toBeNull();
  await screen.rerender(view("b"));
  expect(screen.queryByRole("button", { name: "Alpine" })).toBeNull();
  await fireEvent.press(screen.getByRole("button", { name: "Return" }));
  expect(change).toHaveBeenLastCalledWith(null);
  await screen.rerender(view("b", [items[0]]));
  expect(screen.getByRole("button", { name: "Alpine" })).toBeTruthy();
  expect(
    screen.queryByText("Beach details", { includeHiddenElements: true }),
  ).toBeNull();
});

test("panorama list-detail moves the selected label diagonally, then raises content below the arriving title", async () => {
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(false);
  let at!: (ms: number) => void;
  const timing = jest
    .spyOn(Animated, "timing")
    .mockImplementation((driver, config) => ({
      start() {
        at = (ms) => (driver as Animated.Value).setValue(ms / config.duration!);
      },
      stop: jest.fn(),
      reset: jest.fn(),
    }));
  const { result, rerender } = await renderHook(
    (open: boolean) =>
      useListDetailMotion({ open, width: 420, layout: "panorama" }),
    {
      initialProps: false,
      wrapper: ({ children }) => <Theme>{children}</Theme>,
    },
  );
  const read = (node: unknown) =>
    (node as { __getValue(): number }).__getValue();
  await rerender(true);
  at(97);
  const shift = result.current.selected.transform[0];
  expect("translateX" in shift && read(shift.translateX)).toBeGreaterThan(100);
  expect(read(result.current.list.opacity)).toBe(0);
  at(297);
  const rise = result.current.detail.transform[0];
  expect("translateY" in rise && read(rise.translateY)).toBeGreaterThan(80);
  expect(read(result.current.detailTitle.opacity)).toBe(0);
  at(377);
  expect(read(result.current.detailTitle.opacity)).toBe(1);
  expect(timing).toHaveBeenCalledTimes(1);
});

test("ListDetail keeps the name and optional header outside the detail scroller", async () => {
  await render(
    <Theme reduceMotion>
      <ListDetail
        width={350}
        items={[{ id: "entry" }]}
        value="entry"
        renderRow={() => ({
          accessibilityLabel: "row",
          label: <Text>row</Text>,
        })}
        renderDetail={() => ({
          title: <Text>name</Text>,
          header: <Text>fixed</Text>,
          body: <Text>scroll</Text>,
        })}
      />
    </Theme>,
  );
  const scrolled = (label: string) => {
    let node = screen.getByText(label).parent;
    while (node) {
      if (node.props.nestedScrollEnabled) return true;
      node = node.parent;
    }
    return false;
  };
  expect(scrolled("name")).toBe(false);
  expect(scrolled("fixed")).toBe(false);
  expect(scrolled("scroll")).toBe(true);
});

test("ListDetail scales bar travel with the command area instead of leaving taller bars visible", async () => {
  const { result } = await renderHook(() =>
    useListDetailMotion({ open: true, width: 210, barHeight: 64 }),
  );
  const read = (v: unknown) => (v as { __getValue(): number }).__getValue();
  expect(
    read(result.current.listBar.transform[0].translateY),
  ).toBeGreaterThanOrEqual(64);
  expect(read(result.current.detailBar.transform[0].translateY)).toBe(0);
});
test("ListDetail keeps an exiting profile inert until its single native driver finishes", async () => {
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(false);
  let finish!: () => void;
  const timing = jest
    .spyOn(Animated, "timing")
    .mockImplementation((driver, config) => ({
      start(done) {
        finish = () => {
          (driver as Animated.Value).setValue(Number(config.toValue));
          done?.({ finished: true });
        };
      },
      stop: jest.fn(),
      reset: jest.fn(),
    }));
  await render(
    <Theme>
      <ListDetail
        width={300}
        items={[{ id: "city" }]}
        renderRow={() => ({
          accessibilityLabel: "Open city",
          label: <Text>city</Text>,
        })}
        renderDetail={(_, back) => ({
          title: <Text>Vienna</Text>,
          body: <Button label="Return" onPress={back} />,
        })}
      />
    </Theme>,
  );
  await fireEvent.press(screen.getByRole("button", { name: "Open city" }));
  await act(async () => finish());
  await fireEvent.press(screen.getByRole("button", { name: "Return" }));
  expect(screen.queryByText("Vienna")).toBeNull();
  expect(
    screen.getByText("Vienna", { includeHiddenElements: true }),
  ).toBeTruthy();
  await act(async () => finish());
  expect(
    screen.queryByText("Vienna", { includeHiddenElements: true }),
  ).toBeNull();
  expect(timing).toHaveBeenCalledTimes(2);
});

async function photosHub() {
  await render(<App />);
  const press = async (name: string) =>
    fireEvent.press(screen.getByRole("button", { name }));
  await fireEvent.press(
    await screen.findByRole("button", { name: "Open photos" }),
  );
  return press;
}

test("Photos hub opens albums, a grid and a photo, then backs out one level at a time", async () => {
  const press = await photosHub();
  expect(
    screen.getByRole("tab", { name: "albums", selected: true }),
  ).toBeTruthy();
  await press("Open Camera Roll");
  expect(screen.queryByRole("tab", { name: "albums" })).toBeNull();
  await press("Open Kick-off");
  expect(screen.getByRole("image", { name: "Kick-off" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Open Wedding" })).toBeNull();
  await press("Next photo");
  expect(screen.getByRole("image", { name: "Wedding" })).toBeTruthy();
  await press("Back to grid");
  expect(screen.getByRole("button", { name: "Open Wedding" })).toBeTruthy();
  await press("Back to albums");
  expect(screen.getByRole("button", { name: "Open Camera Roll" })).toBeTruthy();
  await press("Back to Start");
  expect(screen.getByRole("button", { name: "Open photos" })).toBeTruthy();
});

test("Photos hub sections open directly and hardware Back keeps the selected section", async () => {
  const hardware = jest.spyOn(BackHandler, "addEventListener");
  const press = await photosHub();
  await fireEvent.press(screen.getByRole("tab", { name: "favorites" }));
  await press("Open Wedding");
  await act(async () => {
    expect(
      hardware.mock.calls.at(-1)![1]({
        type: "hardwareBackPress",
        timeStamp: 0,
      }),
    ).toBe(true);
  });
  expect(
    screen.getByRole("tab", { name: "favorites", selected: true }),
  ).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Back to albums" })).toBeNull();
});

test("Gallery keeps empty collections safe and drops stale selection when the album goes away", async () => {
  const photo = { id: "1", label: "River", aspectRatio: 1.5 };
  const view = (items: (typeof photo)[]) => (
    <Theme reduceMotion>
      <Gallery
        width={320}
        albums={[{ id: "a", label: "Travel", items }]}
        renderImage={(p) => <Text>{p.label}</Text>}
      />
    </Theme>
  );
  await render(view([photo]));
  await fireEvent.press(screen.getByRole("button", { name: "Open Travel" }));
  await fireEvent.press(screen.getByRole("button", { name: "Open River" }));
  expect(screen.getByRole("image", { name: "River" })).toBeTruthy();
  await screen.rerender(view([]));
  expect(screen.queryByRole("image", { name: "River" })).toBeNull();
  expect(screen.getByText("No photos")).toBeTruthy();
  await screen.rerender(view([photo]));
  expect(screen.queryByRole("image", { name: "River" })).toBeNull();
});

test("Gallery clears the grid before revealing the photo and drops the photo on Back", async () => {
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(false);
  let seek!: (progress: number) => void;
  let finish!: () => void;
  const timing = jest
    .spyOn(Animated, "timing")
    .mockImplementation((driver, options) => ({
      start(done) {
        seek = (p) => (driver as Animated.Value).setValue(p);
        finish = () => {
          seek(options.toValue as number);
          done?.({ finished: true });
        };
      },
      stop: jest.fn(),
      reset: jest.fn(),
    }));
  const { result, rerender } = await renderHook(
    (open: boolean) => useGalleryMotion({ open, height: 350 }),
    {
      initialProps: false,
      wrapper: ({ children }) => <Theme>{children}</Theme>,
    },
  );
  const value = (n: unknown) => (n as { __getValue(): number }).__getValue();
  const y = () => value(result.current.mask.transform[0].translateY);
  const photo = () => value(result.current.photo.opacity);
  await rerender(true);
  expect(y()).toBe(350);
  const advance = (ms: number) =>
    seek(ms / timing.mock.calls.at(-1)![1].duration!);
  advance(67);
  expect(y()).toBeCloseTo(60);
  const interrupted = y();
  await rerender(false);
  expect(y()).toBe(interrupted);
  await rerender(true);
  advance(180);
  expect(y()).toBe(0);
  expect(photo()).toBe(0);
  advance(240);
  expect(photo()).toBe(1);
  await act(async () => finish());
  await rerender(false);
  advance(timing.mock.calls.at(-1)![1].duration! - 300);
  expect(value(result.current.photo.transform[0].translateY)).toBeCloseTo(76);
  expect(y()).toBe(350);
  expect(photo()).toBe(1);
  await act(async () => finish());
  expect(result.current.present).toBe(false);
  expect(timing.mock.calls.every(([, o]) => o.useNativeDriver)).toBe(true);
});

test("Gallery swipes the viewer independently and hardware Back steps through the same album", async () => {
  const hardware = jest.spyOn(BackHandler, "addEventListener");
  const responder = jest.spyOn(PanResponder, "create");
  const press = await photosHub();
  await press("Open Camera Roll");
  await press("Open Kick-off");
  const callbacks = responder.mock.calls.at(-1)![0];
  const event = {} as GestureResponderEvent;
  const gesture = {
    dx: -130,
    dy: 1,
    vx: -0.5,
    numberActiveTouches: 1,
  } as PanResponderGestureState;
  expect(callbacks.onMoveShouldSetPanResponder!(event, gesture)).toBe(true);
  await act(async () => {
    callbacks.onPanResponderGrant?.(event, gesture);
    callbacks.onPanResponderMove?.(event, gesture);
    callbacks.onPanResponderRelease?.(event, gesture);
  });
  expect(screen.getByRole("image", { name: "Wedding" })).toBeTruthy();
  const back = () =>
    act(async () => {
      expect(
        hardware.mock.calls.at(-1)![1]({
          type: "hardwareBackPress",
          timeStamp: 0,
        }),
      ).toBe(true);
    });
  await back();
  expect(screen.getByRole("header", { name: "CAMERA ROLL" })).toBeTruthy();
  await back();
  expect(
    screen.getByRole("tab", { name: "albums", selected: true }),
  ).toBeTruthy();
});

test("Gallery hands the same image view from a drag to the settled page", async () => {
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(false);
  const responder = jest.spyOn(PanResponder, "create");
  function Picture({ id }: { id: string }) {
    const mounted = useRef(id);
    return <Text>{mounted.current + " to " + id}</Text>;
  }
  const items = [
    { id: "north", label: "North" },
    { id: "south", label: "South" },
  ];
  await render(
    <Theme>
      <Gallery
        width={320}
        albums={[{ id: "trip", label: "Trip", items }]}
        renderImage={(p, fit) =>
          fit === "contain" ? <Picture id={p.id} /> : <Text>{p.label}</Text>
        }
      />
    </Theme>,
  );
  await fireEvent.press(screen.getByRole("button", { name: "Open Trip" }));
  await fireEvent.press(screen.getByRole("button", { name: "Open North" }));
  const callbacks = responder.mock.calls.at(-1)![0];
  const e = {} as GestureResponderEvent;
  const g = {
    dx: -180,
    dy: 1,
    vx: -0.4,
    numberActiveTouches: 1,
  } as PanResponderGestureState;
  await act(async () => {
    callbacks.onPanResponderGrant?.(e, g);
    callbacks.onPanResponderMove?.(e, g);
  });
  expect(
    screen.getByText("south to south", { includeHiddenElements: true }),
  ).toBeTruthy();
  await act(async () => {
    callbacks.onPanResponderRelease?.(e, g);
  });
  expect(screen.getByRole("image", { name: "South" })).toBeTruthy();
  expect(screen.getByText("south to south")).toBeTruthy();
});

test.each(["default", "phone"] as const)(
  "retaining visited %s Pivot panels preserves local state without exposing inactive controls",
  async (variant) => {
    function Counter() {
      const [count, set] = useState(0);
      return <Button label={"Draft " + count} onPress={() => set(count + 1)} />;
    }
    const view = (keep = true) => (
      <Theme reduceMotion>
        <Pivot
          variant={variant}
          retainPanels
          items={[
            ...(keep
              ? [{ id: "a", label: "compose", children: <Counter /> }]
              : []),
            { id: "b", label: "sent", children: <Text>Sent mail</Text> },
            { id: "c", label: "spam", children: <Text>Unvisited</Text> },
          ]}
        />
      </Theme>
    );
    await render(view());
    const tab = async (name: string) =>
      fireEvent.press(screen.getByRole("tab", { name }));
    await fireEvent.press(screen.getByRole("button", { name: "Draft 0" }));
    await tab("sent");
    expect(
      screen.queryByText("Unvisited", { includeHiddenElements: true }),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Draft 1" })).toBeNull();
    await tab("compose");
    expect(screen.getByRole("button", { name: "Draft 1" })).toBeTruthy();
    await tab("sent");
    await screen.rerender(view(false));
    expect(
      screen.queryByText("Draft 1", { includeHiddenElements: true }),
    ).toBeNull();
    await screen.rerender(view());
    await tab("compose");
    expect(screen.getByRole("button", { name: "Draft 0" })).toBeTruthy();
  },
);

test.each([12000, 17000])(
  "phone flip uses the same edge and landing times during a %i ms cycle",
  async (duration) => {
    jest.useFakeTimers();
    jest
      .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
      .mockResolvedValue(false);
    let activate!: (value: "active") => void;
    jest.spyOn(AppState, "addEventListener").mockImplementation((_, cb) => {
      activate = cb;
      return { remove: jest.fn() };
    });
    const timing = Animated.timing;
    jest
      .spyOn(Animated, "timing")
      .mockImplementation((v, config) =>
        timing(v, { ...config, useNativeDriver: false }),
      );
    await render(
      <Theme>
        <FlipArtwork
          motion="phone"
          front={<Text>first</Text>}
          back={<Text>second</Text>}
          duration={duration}
        />
      </Theme>,
    );
    await act(async () => activate("active"));
    async function advance(ms: number) {
      await act(async () => {
        jest.advanceTimersByTime(ms);
      });
    }
    const degrees = () =>
      parseFloat(
        StyleSheet.flatten(
          screen.getByText("first", { includeHiddenElements: true }).parent!
            .props.style,
        ).transform[1].rotateX,
      );
    await advance(duration * 0.32 + 255);
    expect(degrees()).toBeGreaterThan(75);
    expect(degrees()).toBeLessThan(102);
    await advance(520);
    expect(degrees()).toBeCloseTo(180);
    await advance(duration * 0.44 - 775 + 255);
    expect(degrees()).toBeGreaterThan(230);
    expect(degrees()).toBeLessThan(282);
    await advance(520);
    expect(degrees()).toBeCloseTo(0);
  },
);

test("StartPager rejects vertical and canceled swipes and commits once even with reduced motion", async () => {
  const responder = jest.spyOn(PanResponder, "create");
  const change = jest.fn();
  const view = (value: "start" | "apps") => (
    <Theme reduceMotion>
      <StartPager
        testID="pager"
        value={value}
        onValueChange={change}
        start={<Text>Tiles here</Text>}
        apps={<Text>Apps here</Text>}
      />
    </Theme>
  );
  await render(view("start"));
  await act(async () => {
    screen
      .getByTestId("pager")
      .props.onLayout({ nativeEvent: { layout: { width: 320 } } });
  });
  const h = responder.mock.calls.at(-1)![0];
  const e = {} as GestureResponderEvent;
  const g = (dx: number, dy = 0) =>
    ({ dx, dy, vx: 0, numberActiveTouches: 1 }) as PanResponderGestureState;
  expect(h.onMoveShouldSetPanResponder!(e, g(15, 45))).toBe(false);
  expect(h.onMoveShouldSetPanResponder!(e, g(-20, 3))).toBe(true);
  await act(async () => {
    h.onPanResponderGrant?.(e, g(0));
    h.onPanResponderMove?.(e, g(-130));
    h.onPanResponderTerminate?.(e, g(-130));
  });
  expect(change).not.toHaveBeenCalled();
  await act(async () => {
    h.onPanResponderGrant?.(e, g(0));
    h.onPanResponderRelease?.(e, g(-130));
  });
  expect(change).toHaveBeenCalledTimes(1);
  expect(change).toHaveBeenCalledWith("apps");
  expect(screen.queryByText("Apps here")).toBeNull();
  await screen.rerender(view("apps"));
  expect(screen.getByText("Apps here")).toBeTruthy();
  expect(screen.queryByText("Tiles here")).toBeNull();
});

test("All apps restores the filtered list on return and clears search before leaving", async () => {
  const hardware = jest.spyOn(BackHandler, "addEventListener");
  await render(<App />);
  await fireEvent.press(
    await screen.findByRole("button", { name: "All apps" }),
  );
  const search = () => screen.getByLabelText("Search applications");
  await fireEvent.changeText(search(), "phot");
  await fireEvent.press(screen.getByRole("button", { name: "photos" }));
  await fireEvent.press(
    screen.getByRole("button", { name: "Back to All apps" }),
  );
  expect(search().props.value).toBe("phot");
  const back = async () =>
    act(async () => {
      expect(
        hardware.mock.calls.at(-1)![1]({
          type: "hardwareBackPress",
          timeStamp: 0,
        }),
      ).toBe(true);
    });
  await back();
  expect(search().props.value).toBe("");
  await back();
  expect(screen.getByRole("button", { name: "Open photos" })).toBeTruthy();
});

test("Start wave uses both axes, hides the neighbors first and keeps the launch tile on the native clock", async () => {
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(false);
  let driver!: Animated.Value;
  let finish!: (result: { finished: boolean }) => void;
  const timing = jest.spyOn(Animated, "timing").mockImplementation((value) => {
    driver = value as Animated.Value;
    return {
      start: (done) => {
        finish = done!;
      },
      stop: jest.fn(),
      reset: jest.fn(),
    };
  });
  const layout = ["a", "b", "c", "d"].map((id) => ({
    id,
    span: { columns: 1, rows: 1 },
  }));
  const view = (show: boolean) => (
    <Theme>
      <TileBoard
        mode="start"
        launchTile="a"
        columns={2}
        gap={0}
        width={400}
        show={show}
        layout={layout}
        renderTile={({ id }) => <Text>{id}</Text>}
      />
    </Theme>
  );
  await render(view(true));
  await screen.rerender(view(false));
  const config = timing.mock.calls.at(-1)![1];
  expect(config.useNativeDriver).toBe(true);
  expect(config.duration).toBeCloseTo(421.9);
  const seek = async (t: number) =>
    act(async () => {
      driver.setValue(1 - t / config.duration!);
    });
  const face = (id: string) =>
    screen.getByText(id, { includeHiddenElements: true }).parent!;
  await seek(225);
  const alpha = (id: string) =>
    StyleSheet.flatten(face(id).props.style).opacity;
  expect(alpha("d")).toBeGreaterThan(0);
  expect(alpha("d")).toBeLessThan(1);
  expect(alpha("a")).toBeCloseTo(1);
  await seek(345);
  for (const id of ["b", "c", "d"]) expect(alpha(id)).toBeCloseTo(0);
  expect(alpha("a")).toBeGreaterThan(0.28);
  await seek(config.duration!);
  expect(alpha("a")).toBeCloseTo(0.28);
  await act(async () => finish({ finished: true }));
  await screen.rerender(view(true));
  const back = timing.mock.calls.at(-1)![1];
  expect(back.duration).toBeCloseTo(453.7);
  expect(back.useNativeDriver).toBe(true);
  await act(async () => {
    driver.setValue(150 / back.duration!);
  });
  expect(alpha("d")).toBeGreaterThan(0);
  expect(alpha("d")).toBeLessThan(1);
  expect(alpha("a")).toBeCloseTo(0);
  await act(async () => {
    driver.setValue(1);
  });
  expect(alpha("a")).toBeCloseTo(1);
});

test("PhoneFrame keeps a draft and dismisses the date selector independently of the page stack", async () => {
  const leave = jest.fn();
  await render(
    <Theme>
      <PhoneStudio width={360} homeLabel="Back to Start" back={leave} />
    </Theme>,
  );
  const input = () => screen.getByLabelText("Reminder");
  await fireEvent.changeText(input(), "dinner");
  await fireEvent.press(screen.getByRole("button", { name: "Phone colors" }));
  expect(screen.queryByLabelText("Reminder")).toBeNull();
  await fireEvent.press(screen.getByLabelText("lime"));
  await fireEvent.press(screen.getByLabelText("Back"));
  expect(input().props.value).toBe("dinner");
  await fireEvent.press(screen.getByRole("button", { name: /Date ·/ }));
  await fireEvent.press(screen.getByLabelText("Next Month"));
  await fireEvent.press(screen.getByRole("button", { name: "cancel" }));
  expect(
    screen.getByRole("button", { name: "Date · 12/16/2026" }),
  ).toBeTruthy();
  expect(leave).not.toHaveBeenCalled();
});

test("PhoneStart accepts a different tile before the return finishes", async () => {
  const layout = ["A", "B"].map((id) => ({
    id,
    span: { columns: 1, rows: 1 },
  }));
  let finishReturn: (() => void) | undefined;
  await render(
    <PhoneFrame
      initialRoute="board"
      navigationBar={false}
      speed={0}
      renderStart={(nav, presence) => (
        <PhoneStart
          {...presence}
          onEntered={() => {
            finishReturn = presence.onEntered;
          }}
          columns={2}
          layout={layout}
          width={360}
          renderTile={({ id }) => (
            <Button
              label={id}
              onPress={() => nav.navigate(id, { selectedId: id })}
            />
          )}
        />
      )}
      render={(id, nav) => <Button label={`close ${id}`} onPress={nav.back} />}
    />,
  );
  const press = (name: string) =>
    fireEvent.press(screen.getByRole("button", { name }));
  await press("A");
  await press("close A");
  expect(finishReturn).toBeDefined();
  await press("B");
  expect(screen.getByRole("button", { name: "close B" })).toBeTruthy();
});

test("PhoneStart inherits both profile and speed, and defers mounting the destination", async () => {
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(false);
  const timing = jest.spyOn(Animated, "timing").mockImplementation(() => ({
    start: jest.fn(),
    stop: jest.fn(),
    reset: jest.fn(),
  }));
  const layout = ["a", "b", "c", "d"].map((id) => ({
    id,
    span: { columns: 1, rows: 1 },
  }));
  await render(
    <PhoneFrame
      version="8.0"
      speed={0.25}
      initialRoute="start"
      navigationBar={false}
      renderStart={(nav, presence) => (
        <PhoneStart
          {...presence}
          layout={layout}
          columns={2}
          gap={0}
          width={400}
          renderTile={({ id }) => (
            <Button
              label={id}
              onPress={() => nav.navigate(id, { selectedId: id })}
            />
          )}
        />
      )}
      render={() => <Text>new page</Text>}
    />,
  );
  await fireEvent.press(screen.getByRole("button", { name: "a" }));
  expect(
    timing.mock.calls.some(
      ([, config]) => config.useNativeDriver && config.duration === 2088,
    ),
  ).toBe(true);
  expect(screen.queryByText("new page")).toBeNull();
});

import { Launcher } from "./Launcher";
test("launcher pins notes from filtered All Apps, edits a tile, saves a note and returns to Start", async () => {
  await render(<Launcher width={360} back={jest.fn()} />);
  const press = async (name: string) =>
    fireEvent.press(await screen.findByRole("button", { name }));
  await press("All apps");
  await fireEvent.changeText(screen.getByLabelText("Search apps"), "notes");
  await press("Pin notes");
  await press("Edit tiles");
  await press("Edit notes");
  await press("wide");
  await press("Move first");
  await press("done");
  await press("Open notes");
  await press("new note");
  await fireEvent.changeText(screen.getByLabelText("Title"), "breakfast");
  await press("save");
  expect(screen.getByText("breakfast")).toBeTruthy();
  await press("Start");
  await press("Open notes");
  await fireEvent.press(screen.getByText("breakfast"));
  expect(screen.getByDisplayValue("breakfast")).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText("Title"), "brunch");
  await press("save");
  expect(screen.queryByText("breakfast")).toBeNull();
  expect(screen.getByText("brunch")).toBeTruthy();
});

test("Checkbox reports the next value and follows the controlled checked state", async () => {
  const change = jest.fn();
  const control = (checked: boolean, disabled = false) => (
    <Theme mode="dark">
      <Checkbox
        label="Pick up apples"
        checked={checked}
        disabled={disabled}
        onValueChange={change}
      />
    </Theme>
  );
  const { rerender } = await render(control(false));
  const checkbox = (checked: boolean) =>
    screen.getByRole("checkbox", { name: "Pick up apples", checked });
  await fireEvent.press(checkbox(false));
  expect(change).toHaveBeenLastCalledWith(true);
  expect(checkbox(false)).toBeTruthy();
  await rerender(control(true));
  await fireEvent.press(checkbox(true));
  expect(change).toHaveBeenLastCalledWith(false);
  await rerender(control(true, true));
  await fireEvent.press(checkbox(true));
  expect(change).toHaveBeenCalledTimes(2);
});

test("shopping list keeps checked items through edits and updates the pinned tile", async () => {
  const { unmount } = await render(<Launcher width={360} back={jest.fn()} />);
  const press = async (name: string) =>
    fireEvent.press(await screen.findByRole("button", { name }));
  await press("All apps");
  await fireEvent.changeText(screen.getByLabelText("Search apps"), "shop");
  await press("Pin shopping list");
  await press("Open shopping list");
  const input = () => screen.getByLabelText("New item");
  await fireEvent.changeText(input(), "milk");
  await fireEvent(input(), "submitEditing");
  await fireEvent.changeText(input(), " bread ");
  await press("Add item");
  await fireEvent.press(screen.getByRole("checkbox", { name: "milk" }));
  await fireEvent.changeText(input(), "eggs");
  await press("Edit milk");
  await fireEvent.changeText(screen.getByLabelText("Title"), "cancelled");
  await press("Back");
  expect(screen.getByDisplayValue("eggs")).toBeTruthy();
  await press("Edit milk");
  await fireEvent.changeText(screen.getByLabelText("Title"), "oat milk");
  await press("save");
  expect(
    screen.getByRole("checkbox", { name: "oat milk", checked: true }),
  ).toBeTruthy();
  await press("Edit bread");
  await fireEvent.changeText(screen.getByLabelText("Title"), "unsaved");
  await press("Start");
  expect(screen.getByText("1 left")).toBeTruthy();
  expect(screen.getByText("bread")).toBeTruthy();
  await unmount();
  await render(<Launcher width={360} back={jest.fn()} />);
  await press("Open shopping list");
  expect(
    screen.getByRole("checkbox", { name: "oat milk", checked: true }),
  ).toBeTruthy();
  await fireEvent.press(screen.getByRole("checkbox", { name: "oat milk" }));
  await press("Start");
  // LiveFace artwork is decorative. Only the tile button is announced.
  for (const text of ["2 left", "bread", "oat milk"])
    expect(
      screen.getByText(text, { includeHiddenElements: true }),
    ).toBeTruthy();
  await press("Open shopping list");
  await press("Edit oat milk");
  await press("delete");
  expect(screen.queryByRole("checkbox", { name: "oat milk" })).toBeNull();
  await fireEvent.press(screen.getByRole("checkbox", { name: "bread" }));
  await press("Back");
  expect(screen.getByText("all done")).toBeTruthy();
});

test("native launcher calculator returns to search and Back clears the filter", async () => {
  await render(<Launcher width={360} back={jest.fn()} />);
  const press = async (name: string) =>
    fireEvent.press(await screen.findByRole("button", { name }));
  await press("All apps");
  await fireEvent.changeText(screen.getByLabelText("Search apps"), "calc");
  await press("Open calculator");
  for (const digit of ["6", "×", "7", "="]) await press(digit);
  expect(screen.getByText("42")).toBeTruthy();
  await press("Back");
  expect(screen.getByDisplayValue("calc")).toBeTruthy();
  await press("Back");
  expect(screen.getByDisplayValue("")).toBeTruthy();
});
test("classic layout adds mail and keeps the inbox accessible on return", async () => {
  await render(<Launcher width={360} back={jest.fn()} />);
  const press = async (name: string) =>
    fireEvent.press(await screen.findByRole("button", { name }));
  await press("Open settings");
  await press("Classic layout");
  await press("Open mail");
  await press("Weekend plans");
  expect(screen.getByText("Meet at the station at ten.")).toBeTruthy();
  await press("Back");
  expect(screen.getByText("Weekend plans")).toBeTruthy();
});
test("the installed Expo example opens Launcher directly from All apps", async () => {
  await render(<App />);
  const press = async (name: string) =>
    fireEvent.press(await screen.findByRole("button", { name }));
  await press("All apps");
  await fireEvent.changeText(
    screen.getByLabelText("Search applications"),
    "launcher",
  );
  await press("Launcher");
  expect(
    await screen.findByRole("button", { name: "Open messaging" }),
  ).toBeTruthy();
});

test("Android Home launches only device rows, handles return, Home, unavailable profiles and removal", async () => {
  const app = {
    id: "10:dev.example/.Entry",
    label: "Example",
    device: true as const,
  };
  const launch = jest.fn(async (_id: string) => {});
  const requestHome = jest.fn(async () => {});
  let receive!: Parameters<import("./HomeHost").HomeHost["connect"]>[0];
  const host = {
    launch,
    requestHome,
    connect: (events: typeof receive) => {
      receive = events;
      return jest.fn();
    },
  };
  await render(<Launcher width={360} host={host} />);
  const press = async (name: string) =>
    fireEvent.press(await screen.findByRole("button", { name }));
  await press("All apps");
  await act(() => receive.catalog([app]));
  await press("App actions Example");
  await press("Pin to Start");
  await press("Open Example");
  expect(launch).toHaveBeenCalledWith(app.id);
  await act(() => receive.catalog([]));
  expect(screen.queryByLabelText("Open Example")).toBeNull();
  await act(() => receive.catalog([app]));
  await press("Open Example");
  launch.mockRejectedValueOnce(new Error("unavailable"));
  await press("Open Example");
  expect(await screen.findByText("Could not open Example")).toBeTruthy();
  await press("Open settings");
  await press("Choose Home app");
  expect(requestHome).toHaveBeenCalledTimes(1);
  await act(() => receive.home());
  await press("All apps");
  await act(() => receive.removed("10:dev.example/"));
  await act(() => receive.home());
  expect(screen.queryByRole("button", { name: "Open Example" })).toBeNull();
  expect(launch).toHaveBeenCalledTimes(3);
});

test("a large Android catalog mounts a bounded window and still finds the last entry", async () => {
  const apps = Array.from({ length: 500 }, (_, i) => ({
    id: "0:dev.test/.App" + i,
    label: "Device " + i,
    device: true as const,
  }));
  await render(
    <Launcher
      width={360}
      host={{
        launch: jest.fn(),
        requestHome: jest.fn(),
        connect(events) {
          events.catalog(apps);
          return () => {};
        },
      }}
    />,
  );
  await fireEvent.press(
    await screen.findByRole("button", { name: "All apps" }),
  );
  expect(screen.getAllByLabelText(/^Open /).length).toBeLessThan(80);
  await fireEvent.changeText(
    screen.getByLabelText("Search apps"),
    "device 499",
  );
  await fireEvent.press(await screen.findByLabelText("Pin Device 499"));
  expect(await screen.findByLabelText("Open Device 499")).toBeTruthy();
});

test("re-enabling the pager after returning to Start schedules no stationary animation", async () => {
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(false);
  const timing = jest.spyOn(Animated, "timing");
  const page = (disabled: boolean) => (
    <Theme>
      <StartPager
        testID="pager"
        value="start"
        disabled={disabled}
        onValueChange={jest.fn()}
        start={<Text>Start</Text>}
        apps={<Text>Apps</Text>}
      />
    </Theme>
  );
  await render(page(false));
  await act(() =>
    screen
      .getByTestId("pager")
      .props.onLayout({ nativeEvent: { layout: { width: 360 } } }),
  );
  await screen.rerender(page(true));
  timing.mockClear();
  await screen.rerender(page(false));
  expect(timing).not.toHaveBeenCalled();
});

test("the native pager starts settling before the controlled page update and does not restart on commit", async () => {
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(false);
  const responder = jest.spyOn(PanResponder, "create");
  const calls: string[] = [];
  const timing = jest.spyOn(Animated, "timing").mockImplementation(() => ({
    start: () => {
      calls.push("settle");
    },
    stop: jest.fn(),
    reset: jest.fn(),
  }));
  function Pager() {
    const [value, set] = useState<"start" | "apps">("start");
    return (
      <Theme>
        <StartPager
          testID="pager"
          value={value}
          onValueChange={(v) => {
            calls.push(v);
            set(v);
          }}
          start={<Text>Start</Text>}
          apps={<Text>Apps</Text>}
        />
      </Theme>
    );
  }
  await render(<Pager />);
  await act(() =>
    screen
      .getByTestId("pager")
      .props.onLayout({ nativeEvent: { layout: { width: 360 } } }),
  );
  const h = responder.mock.calls.at(-1)![0],
    e = {} as GestureResponderEvent;
  const swipe = {
    dx: -240,
    dy: 0,
    vx: 0,
    numberActiveTouches: 1,
  } as PanResponderGestureState;
  await act(() => {
    h.onPanResponderGrant?.(e, swipe);
    h.onPanResponderMove?.(e, swipe);
    h.onPanResponderRelease?.(e, swipe);
  });
  expect(calls).toEqual(["settle", "apps"]);
  expect(timing.mock.calls.at(-1)![1]).toMatchObject({
    useNativeDriver: true,
    duration: 350,
    toValue: 1,
  });
  if (Platform.OS === "android") {
    const ease = timing.mock.calls.at(-1)![1].easing!;
    expect(ease(0)).toBeGreaterThan(0);
    expect(ease(0)).toBeLessThan(ease(1 / 21));
    expect(ease(1)).toBe(1);
  }
});

test("native Start previews a held move, rolls back cancellation and keeps a dropped tile", async () => {
  await render(<Launcher width={360} back={jest.fn()} />);
  const touch = (x: number) => ({
    nativeEvent: { pageX: x, pageY: 90, touches: [{ pageX: x, pageY: 90 }] },
  });
  const drag = async (name: string) => {
    const button = await screen.findByLabelText(name);
    await fireEvent(button, "touchStart", touch(270));
    await fireEvent(button, "longPress", touch(270));
    await fireEvent(button, "touchMove", touch(92));
  };
  const first = () =>
    screen.getAllByRole("button", { name: /^(Open|Edit) (people|phone)$/ })[0]
      .props.accessibilityLabel;
  await drag("Open people");
  expect(first()).toBe("Edit people");
  await fireEvent(
    screen.getByLabelText("Edit people"),
    "touchCancel",
    touch(92),
  );
  expect(first()).toMatch(/phone$/);
  await drag(
    screen.queryByLabelText("Edit people") ? "Edit people" : "Open people",
  );
  await fireEvent(screen.getByLabelText("Edit people"), "touchEnd", touch(92));
  await fireEvent.press(await screen.findByRole("button", { name: "done" }));
  expect(first()).toBe("Open people");
});

test("a native folder opens an app and can be ungrouped", async () => {
  await render(<Launcher width={360} back={jest.fn()} />);
  const press = async (name: string) =>
    fireEvent.press(await screen.findByRole("button", { name }));
  await press("Edit tiles");
  await press("Edit people");
  await press("New folder");
  await fireEvent.changeText(screen.getByLabelText("Folder name"), "friends");
  await press("Add phone");
  await press("Save folder");
  await press("Open friends");
  await press("Open phone");
  expect(await screen.findByLabelText("Keypad")).toBeTruthy();
  await press("Back");
  await press("Open friends");
  await press("Edit folder");
  await press("Ungroup");
  expect(await screen.findByLabelText("Open phone")).toBeTruthy();
});

test("device-first Android Start seeds launchable apps, provides app info and remembers pins on refresh", async () => {
  const app = {
    id: "0:dev.real/.Camera",
    label: "Camera",
    device: true as const,
  };
  const details = jest.fn(async () => {});
  let receive!: Parameters<import("./HomeHost").HomeHost["connect"]>[0];
  await render(
    <Launcher
      width={360}
      host={{
        deviceFirst: true,
        details,
        launch: jest.fn(),
        requestHome: jest.fn(),
        connect(events) {
          receive = events;
          events.catalog([app]);
          return jest.fn();
        },
      }}
    />,
  );
  const press = async (name: string) =>
    fireEvent.press(await screen.findByRole("button", { name }));
  await screen.findByLabelText("Open Camera");
  expect(screen.queryByLabelText("Open camera")).toBeNull();
  await press("Edit tiles");
  await press("Edit Camera");
  await press("Unpin");
  await act(() => receive.catalog([app]));
  expect(screen.queryByLabelText("Open Camera")).toBeNull();
  await press("All apps");
  await press("App actions Camera");
  await press("App info Camera");
  expect(details).toHaveBeenCalledWith(app.id);
  await press("App actions Camera");
  await press("Pin to Start");
  expect(await screen.findByLabelText("Open Camera")).toBeTruthy();
});

test("a device shortcut uses its own ID and returns to All apps", async () => {
  const app = {
    id: "0:dev.example/.Entry",
    label: "Example",
    device: true as const,
  };
  const launch = jest.fn();
  const launchShortcut = jest.fn(async () => {});
  const shortcuts = jest.fn(async () => [
    { id: "recent", label: "Open recent" },
  ]);
  await render(
    <Launcher
      width={360}
      host={{
        launch,
        shortcuts,
        launchShortcut,
        details: jest.fn(),
        requestHome: jest.fn(),
        connect(events) {
          events.catalog([app]);
          return jest.fn();
        },
      }}
    />,
  );
  const press = async (name: string) =>
    fireEvent.press(await screen.findByRole("button", { name }));
  await press("All apps");
  await press("App actions Example");
  await press("Open recent");
  expect(launchShortcut).toHaveBeenCalledWith(app.id, "recent");
  expect(launch).not.toHaveBeenCalled();
  expect(await screen.findByLabelText("Search apps")).toBeTruthy();
});

test.each(["start", "apps", "apps then Home"])(
  "Android prepares %s under Recents before the external launch resolves",
  async (path) => {
    const pane = path === "start" ? "start" : "apps";
    const app = {
      id: "0:dev.example/.Entry",
      label: "Example",
      device: true as const,
    };
    const listeners = jest.spyOn(AppState, "addEventListener");
    let finish!: () => void;
    const resume = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const launch = jest.fn(() => resume);
    let receive!: Parameters<import("./HomeHost").HomeHost["connect"]>[0];
    await render(
      <Launcher
        width={360}
        host={{
          deviceFirst: true,
          launch,
          requestHome: jest.fn(),
          connect(events) {
            receive = events;
            events.catalog([app]);
            return jest.fn();
          },
        }}
      />,
    );
    const press = async (name: string) =>
      fireEvent.press(await screen.findByRole("button", { name }));
    if (pane === "apps") {
      await press("All apps");
      await fireEvent.changeText(screen.getByLabelText("Search apps"), "exam");
    }
    const header = screen.queryByLabelText("Search apps");
    const letter = screen.queryByLabelText("Jump to a letter from E");
    const original = await screen.findByRole("button", {
      name: "Open Example",
    });
    await fireEvent.press(original);
    expect(launch).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Open Example" })).toBeNull();
    await act(() => {
      for (const [event, listener] of listeners.mock.calls)
        if (event === "change") listener("background");
    });
    // Views that completed a native departure can remain transparent in
    // Fabric. Discard those views once, while the external app covers Pane.
    const restored = screen.getByRole("button", { name: "Open Example" });
    expect(restored === original).toBe(false);
    if (pane === "apps") {
      expect(screen.getByLabelText("Search apps") === header).toBe(false);
      expect(screen.getByLabelText("Jump to a letter from E") === letter).toBe(
        false,
      );
      expect(screen.getByDisplayValue("exam")).toBeTruthy();
    }
    await fireEvent.press(restored);
    expect(launch).toHaveBeenCalledTimes(1);
    if (path === "apps then Home") await act(() => receive.home());
    await act(() => {
      for (const [event, listener] of listeners.mock.calls)
        if (event === "change") listener("active");
    });
    await act(async () => {
      finish();
      await resume;
    });
    if (path !== "apps then Home") {
      expect(
        screen.getByRole("button", { name: "Open Example" }) === restored,
      ).toBe(true);
    }
    if (path === "apps") {
      expect(screen.getByDisplayValue("exam")).toBeTruthy();
    } else {
      await press("All apps");
      expect(await screen.findByLabelText("Search apps")).toBeTruthy();
      expect(screen.queryByDisplayValue("exam")).toBeNull();
    }
  },
);

test("Home wins over a late external completion from All apps", async () => {
  const app = {
    id: "0:dev.example/.Entry",
    label: "Example",
    device: true as const,
  };
  let finish!: () => void;
  const resume = new Promise<void>((resolve) => {
    finish = resolve;
  });
  let receive!: Parameters<import("./HomeHost").HomeHost["connect"]>[0];
  await render(
    <Launcher
      width={360}
      host={{
        launch: () => resume,
        requestHome: jest.fn(),
        connect(events) {
          receive = events;
          events.catalog([app]);
          return jest.fn();
        },
      }}
    />,
  );
  const press = async (name: string) =>
    fireEvent.press(await screen.findByRole("button", { name }));
  await press("All apps");
  await press("Open Example");
  await act(() => receive.home());
  await act(async () => {
    finish();
    await resume;
  });
  await press("Open settings");
  expect(await screen.findByLabelText("Choose Home app")).toBeTruthy();
});

test("the launcher calendar remembers the month and saves against the selected date", async () => {
  await render(<Launcher width={360} back={jest.fn()} />);
  const press = async (name: string) =>
    fireEvent.press(await screen.findByRole("button", { name }));
  await press("Open calendar");
  await press("Next month");
  const today = new Date();
  const label = new Date(
    today.getFullYear(),
    today.getMonth() + 1,
    14,
  ).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  await press(label);
  await press("new event");
  await fireEvent.changeText(screen.getByLabelText("Title"), "Lunch in town");
  await press("save");
  expect(await screen.findByLabelText(label + ", 1 event")).toBeTruthy();
  await press("Lunch in town");
  await press("delete");
  expect(await screen.findByText("No events")).toBeTruthy();
});
test("launcher contacts open a conversation and delivery updates the thread preview", async () => {
  await render(<Launcher width={360} back={jest.fn()} />);
  const press = async (name: string) =>
    fireEvent.press(await screen.findByRole("button", { name }));
  await press("Open people");
  await fireEvent.press(await screen.findByRole("tab", { name: "together" }));
  await press("Maya Chen");
  await press("message");
  await fireEvent.changeText(screen.getByLabelText("Message"), "Meet at four");
  await press("send");
  expect(screen.getByText("Meet at four")).toBeTruthy();
  await press("Start");
  await press("Open messaging");
  expect(await screen.findByText("Meet at four")).toBeTruthy();
});

test("the calendar can page through weeks and return to the month without leaving the app", async () => {
  await render(<Launcher width={360} back={jest.fn()} />);
  const press = async (name: string) =>
    fireEvent.press(await screen.findByRole("button", { name }));
  await press("Open calendar");
  await press("Change view");
  await press("week");
  await press("Next week");
  expect(
    screen.getAllByRole("button", { name: /^[A-Za-z]+ \d+, \d{4}$/ }),
  ).toHaveLength(7);
  await press("Show month");
  await press("Change view");
  await press("day");
  expect(screen.getByText("11 PM")).toBeTruthy();
  await press("Next day");
  await press("Change view");
  await press("month");
  expect(screen.getByLabelText("Next month")).toBeTruthy();
});
test("native command captions and phone keypad close one layer at a time", async () => {
  await render(<Launcher width={360} back={jest.fn()} />);
  const press = async (name: string) =>
    fireEvent.press(await screen.findByRole("button", { name }));
  await press("Open calendar");
  await press("Command labels");
  expect(screen.getByText("new event")).toBeTruthy();
  await press("Back");
  expect(screen.queryByText("new event")).toBeNull();
  await press("Start");
  await press("Open phone");
  await press("Keypad");
  await press("Back");
  expect(await screen.findByLabelText("Keypad")).toBeTruthy();
});

test("packed navigation exposes the measured detail paths and mirrored period distances", () => {
  const name = { x: 16, y: 100, width: 210, height: 40, id: "name" };
  const sample = (transition: typeof threadTransition, ms: number) => {
    const { tracks, duration } = planPhoneMotion(
      { width: 420, height: 700 },
      [name],
      { transition, leg: "forwardOut", selectedId: "name" },
    );
    return phoneSample(tracks[0], ms / duration);
  };
  expect(sample(threadTransition, 84).y).toBeCloseTo(86);
  expect(sample(threadTransition, 84).scaleY).toBeCloseTo(0.85);
  expect(sample(profileTransition, 97).x).toBeCloseTo(156);
  expect(sample(profileTransition, 97).y).toBeCloseTo(86);
  expect(phoneChangeMotion("period", true).x).toBe(
    -phoneChangeMotion("period", false).x,
  );
});

test("the packed phone SDK keeps panorama type moving after the collection and reveals a single camera plane", () => {
  const size = { width: 360, height: 640 };
  const parts = [
    { ...size, id: "heading", x: 0, y: 0, role: "title" as const },
    { ...size, id: "list", x: 0, y: 80 },
  ];
  const [type, list] = planPhoneMotion(size, parts, {
    leg: "forwardIn",
    preset: "panorama",
  }).tracks;
  expect(phoneSample(type, 0.5).x).toBeGreaterThan(phoneSample(list, 0.5).x);
  expect(phoneSample(list, 1).x).toBe(0);
  const surface = planPhoneMotion(size, parts, {
    leg: "forwardIn",
    preset: "surface",
  });
  expect(surface.tracks.map((t) => t.id)).toEqual([""]);
  expect(phoneSample(surface.tracks[0], 0).opacity).toBe(0);
  const pivot = planPhoneMotion(size, parts, {
    leg: "forwardIn",
    preset: "pivot",
  });
  expect(pivot.tracks[1].delay).toBeGreaterThan(pivot.tracks[0].delay);
  const inbox = planPhoneMotion(size, parts, {
    leg: "forwardIn",
    preset: "pivot-list",
  });
  expect(inbox.tracks[1].delay).toBeGreaterThan(pivot.tracks[1].delay);
});

test("packed native page transitions preserve the two clocks and the selected row", () => {
  const screen = { width: 360, height: 800 };
  const row = { id: "sender", x: 0, y: 112, width: 360, height: 66 };
  const leave = planPhoneMotion(screen, [row], {
    leg: "forwardOut",
    transition: pageTransitions.reader,
    selectedId: "sender",
  });
  expect(phoneSample(leave.tracks[0], 0.5).y).toBeGreaterThan(90);
  const enter = planPhoneMotion(screen, [row], {
    leg: "forwardIn",
    transition: pageTransitions.document,
  });
  expect(phoneSample(enter.tracks[0], 0.45).opacity).toBe(1);
  const turn = planPhoneMotion(screen, [row], {
    leg: "forwardOut",
    preset: "turnstile",
  });
  expect(turn.tracks.map((t) => t.id)).toEqual([""]);
  expect(turn.duration).toBe(85);
});

test("launcher keeps the lower alphabet modal accessible and preserves the apps filter", async () => {
  await render(<Launcher width={360} back={jest.fn()} />);
  const press = async (name: string) =>
    fireEvent.press(await screen.findByRole("button", { name }));
  expect(screen.queryByText("All apps")).toBeNull();
  expect(screen.queryByText("Edit tiles")).toBeNull();
  await press("All apps");
  await fireEvent.changeText(screen.getByLabelText("Search apps"), "notes");
  await press("Jump to a letter");
  expect(screen.queryByRole("button", { name: "Open notes" })).toBeNull();
  expect(
    screen.getByLabelText("Jump to A").props.accessibilityState.disabled,
  ).toBe(true);
  await press("Close alphabet");
  expect(screen.getByDisplayValue("notes")).toBeTruthy();
  await press("Jump to a letter from N");
  await press("Jump to N");
  expect(await screen.findByLabelText("Open notes")).toBeTruthy();
});

test("weather replays a feed interruption and restores the last place on Start", async () => {
  jest.useFakeTimers();
  const { unmount } = await render(<Launcher width={360} back={jest.fn()} />);
  const press = async (name: string) =>
    fireEvent.press(await screen.findByRole("button", { name }));
  await press("All apps");
  await fireEvent.changeText(screen.getByLabelText("Search apps"), "weath");
  await press("Pin weather");
  await press("Open weather");
  expect(await screen.findByText("Loading sample weather…")).toBeTruthy();
  expect(screen.getByText("Showers")).toBeTruthy();
  await fireEvent.press(screen.getByRole("tab", { name: "forecast" }));
  expect(screen.getByText("Tomorrow")).toBeTruthy();
  await press("places");
  await press("Remove Tokyo");
  await press("Add Helsinki");
  expect(await screen.findByText("Snow")).toBeTruthy();
  await screen.findByText(/Sample data · °C/);
  await press("refresh");
  expect(await screen.findByText("-3°")).toBeTruthy();
  await press("refresh");
  expect(await screen.findByText(/Sample feed interrupted/)).toBeTruthy();
  expect(screen.getByText("-3°")).toBeTruthy();
  await press("Retry");
  expect(await screen.findByText("-4°")).toBeTruthy();
  await press("Start");
  await unmount();
  await render(<Launcher width={360} back={jest.fn()} />);
  await screen.findByRole("button", { name: "Open weather" });
  expect(
    screen.getByText("Helsinki", { includeHiddenElements: true }),
  ).toBeTruthy();
  await press("Open weather");
  await press("places");
  expect(screen.getByRole("button", { name: "Add Tokyo" })).toBeTruthy();
  await press("Remove Helsinki");
  await press("View Seattle");
  expect(await screen.findByText("Showers")).toBeTruthy();
  await press("Back");
  expect(
    screen.getByText("Seattle", { includeHiddenElements: true }),
  ).toBeTruthy();
}, 15000);

test("PhoneStart grows spans inside a narrow parent without changing the stored layout", async () => {
  const layout = [{ id: "station", span: { columns: 2, rows: 2 } }];
  await render(
    <PhoneStart
      responsive={{ minWidth: 140, minHeight: 140 }}
      width={272}
      columns={4}
      gap={8}
      layout={layout}
      renderTile={(_, size) => (
        <NativeText>{size.width + " by " + size.height}</NativeText>
      )}
    />,
  );
  const scale = Math.max(1, Dimensions.get("window").fontScale);
  const rows = Math.ceil((140 * scale + 8) / 70);
  expect(screen.getByText("272 by " + (rows * 70 - 8))).toBeTruthy();
  expect(layout[0].span).toEqual({ columns: 2, rows: 2 });
});
test("PhoneChange announces only committed changes even with motion disabled", async () => {
  const announce = jest
    .spyOn(AccessibilityInfo, "announceForAccessibility")
    .mockImplementation(() => {});
  try {
    const page = (value: number) => (
      <PhoneFrame
        initialRoute="A"
        speed={0}
        render={() => (
          <PhoneChange value={value} announcement="Bike held">
            <NativeText>{value}</NativeText>
          </PhoneChange>
        )}
      />
    );
    await render(page(1));
    expect(announce).not.toHaveBeenCalled();
    await screen.rerender(page(2));
    await screen.rerender(page(2));
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith("Bike held");
  } finally {
    announce.mockRestore();
  }
});

test("Home can remove the current ticket without querying a retired record", async () => {
  function Wallet() {
    const [ticket, remove] = useState<string | undefined>("T101");
    return (
      <PhoneFrame
        initialRoute="home"
        speed={0}
        navigationBar={false}
        render={(route, nav) => {
          if (route === "home")
            return ticket ? (
              <Button label="open" onPress={() => nav.navigate("ticket")} />
            ) : (
              <NativeText>empty</NativeText>
            );
          if (!ticket) throw new Error("stale lookup");
          return route === "ticket" ? (
            <Button label="cancel" onPress={() => nav.navigate("question")} />
          ) : (
            <Button
              label="confirm"
              onPress={() => {
                if (nav.home()) remove(undefined);
              }}
            />
          );
        }}
      />
    );
  }
  await render(<Wallet />);
  for (const name of ["open", "cancel", "confirm"])
    await fireEvent.press(screen.getByRole("button", { name }));
  expect(screen.getByText("empty")).toBeTruthy();
});

test("RadioGroup honors disabled choices, controlled values and field feedback", async () => {
  const change = jest.fn();
  const field = (value: string, disabled = false) => (
    <RadioGroup
      label="Passengers"
      required
      value={value}
      disabled={disabled}
      error="Choose a seat"
      onValueChange={change}
      options={[
        { value: "1", label: "One" },
        { value: "2", label: "Two", description: "Pair" },
        { value: "3", label: "Three", disabled: true },
      ]}
    />
  );
  await render(field("1"));
  const radio = (name: string) => screen.getByRole("radio", { name });
  expect(screen.getByRole("alert")).toBeTruthy();
  expect(radio("Two").props.accessibilityHint).toContain("Pair");
  await fireEvent.press(radio("One"));
  await fireEvent.press(radio("Three"));
  expect(change).not.toHaveBeenCalled();
  await fireEvent.press(radio("Two"));
  expect(change).toHaveBeenCalledWith("2");
  expect(radio("One").props.accessibilityState.checked).toBe(true);
  await screen.rerender(field("2", true));
  expect(radio("Two").props.accessibilityState.checked).toBe(true);
  await fireEvent.press(radio("One"));
  expect(change).toHaveBeenCalledTimes(1);
});

test("RadioGroup keeps an uncontrolled selection", async () => {
  await render(
    <RadioGroup
      label="Seats"
      defaultValue="a"
      options={[
        { value: "a", label: "A" },
        { value: "b", label: "B" },
      ]}
    />,
  );
  await fireEvent.press(screen.getByRole("radio", { name: "B" }));
  expect(
    screen.getByRole("radio", { name: "A" }).props.accessibilityState.checked,
  ).toBe(false);
  expect(
    screen.getByRole("radio", { name: "B" }).props.accessibilityState.checked,
  ).toBe(true);
});
