import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BackHandler,
  Keyboard,
  ScrollView,
  StatusBar,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import Storage from "@react-native-async-storage/async-storage";
import {
  Theme,
  Text,
  TileHub,
  PhonePage,
  StartPager,
  type StartPage,
  Button,
  Pressable,
  useTileLayout,
  restoreTileLayout,
  useTheme,
  type TileEditAction,
  type TileLayout,
  type Accent,
} from "@pane-ui/react-native";
import { catalog, defaultLayout, definitions, StartTile } from "./StartTiles";
import {
  Brand,
  Wallpaper,
  Command,
  Palette,
  Greeting,
  Featured,
  visit,
  site,
} from "./Surface";
import { AllApps } from "./AllApps";
import { Detail } from "./Detail";

const storageKey = "pane-ui-native-start-v1";
type State = { layout: TileLayout; accent: Accent };
const defaults: State = { layout: defaultLayout, accent: "blue" };

export default function App() {
  const [state, update] = useState<State>(defaults);
  const [loaded, ready] = useState(false);
  const [notice, report] = useState("");
  useEffect(() => {
    let mounted = true;
    Storage.getItem(storageKey)
      .then((raw) => {
        if (!mounted || !raw) return;
        const saved = JSON.parse(raw);
        const layout = restoreTileLayout(saved.layout, catalog);
        if (
          !layout ||
          !["blue", "violet", "magenta", "green", "orange"].includes(
            saved.accent,
          )
        )
          throw new Error("Invalid Start");
        update({ layout, accent: saved.accent });
      })
      .catch(() => {
        if (mounted)
          report("Saved Start was unavailable. Showing the original tiles.");
      })
      .finally(() => {
        if (mounted) ready(true);
      });
    return () => {
      mounted = false;
    };
  }, []);
  function save(change: Partial<State>) {
    const next = { ...state, ...change };
    update(next);
    Storage.setItem(storageKey, JSON.stringify(next)).catch(() =>
      report("Changes will last for this session only."),
    );
  }
  return (
    <SafeAreaProvider>
      <Theme style={{ flex: 1 }} accent={state.accent}>
        <StatusBar barStyle="light-content" />
        <Wallpaper />
        {loaded && <Start layout={state.layout} save={save} notice={notice} />}
      </Theme>
    </SafeAreaProvider>
  );
}

function Start({
  layout: initialLayout,
  save,
  notice,
}: {
  layout: TileLayout;
  save: (change: Partial<State>) => void;
  notice: string;
}) {
  const { width, fontScale } = useWindowDimensions();
  const { reduceMotion, colors } = useTheme();
  const contentWidth = Math.min(width * 0.9, 570);
  const [page, setPage] = useState<StartPage>("start");
  const [query, setQuery] = useState("");
  const list = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const listTop = useRef(0);
  const apps = page === "apps";
  const changePage = useCallback((next: StartPage) => {
    Keyboard.dismiss();
    if (next === "start") {
      setQuery("");
      list.current?.scrollTo({ y: 0, animated: false });
      listTop.current = 0;
    }
    setPage(next);
  }, []);
  const [inDetail, setInDetail] = useState(false);
  const [destination, navigate] = useState<string | null>(null);
  const [panel, setPanel] = useState<"edit" | "pin" | "color" | null>(null);
  const [selected, select] = useState("people");
  const [paused, pause] = useState(false);
  const editor = useTileLayout({
    tiles: catalog,
    initialLayout,
    resetLayout: defaultLayout,
    onLayoutChange: (layout) => save({ layout }),
  });
  const { layout } = editor;
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const previous = useRef(0);
  const offsetY = useRef(0);
  const stationsY = useRef(0);
  const scrollFrame = useRef<number | null>(null);
  function restoreScroll(y: number) {
    if (scrollFrame.current !== null) cancelAnimationFrame(scrollFrame.current);
    scrollFrame.current = requestAnimationFrame(() =>
      (apps ? list : scroll).current?.scrollTo({ y, animated: false }),
    );
  }
  useEffect(
    () => () => {
      if (scrollFrame.current !== null)
        cancelAnimationFrame(scrollFrame.current);
    },
    [],
  );
  function stationHandoff(id: string | null) {
    if (id) stationsY.current = offsetY.current;
    restoreScroll(id ? 0 : stationsY.current);
  }
  const current = layout.find((item) => item.id === selected) ?? layout[0];
  const index = layout.indexOf(current);
  const available = catalog.filter(
    (tile) => !layout.some((entry) => entry.id === tile.id),
  );
  const editing = panel === "edit";
  const linear = contentWidth < 277 || fontScale > 1.35;
  function edit(action: TileEditAction) {
    if (!editor.edit(action)) return;
    select(
      action.type === "unpin"
        ? layout[index + 1]?.id ?? layout[index - 1]?.id ?? ""
        : action.id,
    );
    setPanel("edit");
  }
  function open(id: string) {
    Keyboard.dismiss();
    const tile = definitions.get(id);
    if (tile?.cover) {
      visit(site + "/examples/" + tile.cover);
      return;
    }
    if (id === "theme") {
      setPanel("color");
      return;
    }
    if (id === "motion" || id === "accessibility" || id === "buttons") {
      visit(
        site +
          "/docs/" +
          (id === "accessibility" ? "accessibility-support" : id),
      );
      return;
    }
    setPanel(null);
    navigate(id);
  }
  const back = useCallback(() => {
    if (panel) {
      setPanel(null);
      return true;
    }
    if (inDetail || destination) {
      navigate(null);
      return true;
    }
    if (apps) {
      if (query) {
        Keyboard.dismiss();
        setQuery("");
      } else changePage("start");
      return true;
    }
    return false;
  }, [panel, inDetail, destination, apps, query, changePage]);
  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      back,
    );
    return () => subscription.remove();
  }, [back]);
  const boardLayout = useMemo(
    () =>
      linear
        ? layout.map(({ id }) => ({ id, span: { columns: 4, rows: 2 } }))
        : layout,
    [layout, linear],
  );
  const active = definitions.get(current?.id);
  function resize() {
    if (!active || !current) return;
    const sizes = active.sizes;
    const i = sizes.findIndex((size) => size.columns === current.span.columns);
    edit({
      type: "resize",
      id: current.id,
      span: sizes[(i + 1) % sizes.length],
    });
  }
  function pin(id: string) {
    if (layout.some((t) => t.id === id)) {
      select(id);
      setPanel("edit");
    } else edit({ type: "pin", id });
    requestAnimationFrame(() =>
      scroll.current?.scrollToEnd({ animated: !reduceMotion }),
    );
  }

  function handoff(id: string | null) {
    const offset = id ? 0 : apps ? listTop.current : previous.current;
    setInDetail(id !== null);
    restoreScroll(offset);
  }
  const detail = (id: string) => (
    <Detail
      homeLabel={apps ? "Back to All apps" : "Back to Start"}
      width={contentWidth}
      id={id}
      back={back}
      open={navigate}
      onStationHandoff={stationHandoff}
    />
  );
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <StartPager
        value={page}
        onValueChange={changePage}
        disabled={panel !== null || destination !== null || inDetail}
        apps={
          <ScrollView
            ref={list}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={{
              width: contentWidth,
              alignSelf: "center",
              paddingBottom: 32,
            }}
            onScroll={(event) => {
              if (!apps) return;
              offsetY.current = event.nativeEvent.contentOffset.y;
              if (!destination && !inDetail) listTop.current = offsetY.current;
            }}
            scrollEventThrottle={32}
          >
            <TileHub
              width={contentWidth}
              columns={1}
              titleTransition="phone"
              layout={[]}
              value={apps ? destination : null}
              onValueChange={navigate}
              onHandoff={handoff}
              renderTile={() => null}
              renderDetail={detail}
              renderStart={(presence) => (
                <PhonePage
                  {...presence}
                  preset="apps"
                  direction={presence.show ? "backward" : "forward"}
                >
                  <AllApps
                    open={open}
                    home={() => changePage("start")}
                    query={query}
                    setQuery={setQuery}
                  />
                </PhonePage>
              )}
            />
          </ScrollView>
        }
        start={
          <ScrollView
            ref={scroll}
            contentContainerStyle={{
              width: contentWidth,
              alignSelf: "center",
              paddingTop: 4,
              paddingBottom: 28,
            }}
            onScroll={(event) => {
              if (apps) return;
              offsetY.current = event.nativeEvent.contentOffset.y;
              if (!inDetail && !destination)
                previous.current = event.nativeEvent.contentOffset.y;
            }}
            scrollEventThrottle={32}
          >
            <Brand
              home={() => {
                setPanel(null);
                navigate(null);
                previous.current = 0;
                scroll.current?.scrollTo({ y: 0, animated: !reduceMotion });
              }}
              docs={() =>
                destination === "docs" ? visit(site + "/docs") : open("docs")
              }
            />
            {notice !== "" && <Text accessibilityRole="alert">{notice}</Text>}
            <TileHub
              mode="start"
              pagePreset={destination === "people" ? "hub" : "auto"}
              value={apps ? null : destination}
              onValueChange={navigate}
              onHandoff={handoff}
              width={contentWidth}
              gap={width < 365 ? 5 : 8}
              columns={linear ? 4 : 6}
              layout={boardLayout}
              appear
              header={<Greeting />}
              empty={
                <Button
                  label="Pin your first tile"
                  onPress={() => setPanel("pin")}
                />
              }
              renderTile={(item, size, { active }) => (
                <StartTile
                  item={item}
                  {...size}
                  paused={apps || paused || panel !== null || !active}
                  editing={editing}
                  selected={item.id === current?.id}
                  open={() => open(item.id)}
                  select={() => {
                    select(item.id);
                    setPanel("edit");
                  }}
                />
              )}
              renderDetail={detail}
              footer={
                <>
                  {!editing && (
                    <View style={{ flexDirection: "row", marginTop: 15 }}>
                      <Command
                        icon="edit"
                        label="Edit tiles"
                        action={() => setPanel("edit")}
                      />
                      <Command
                        icon="pin"
                        label="Pin tiles"
                        action={() => setPanel("pin")}
                        disabled={!available.length}
                      />
                      <Command
                        icon="color"
                        label="Color"
                        action={() => setPanel("color")}
                      />
                      <Command
                        icon={paused ? "resume" : "pause"}
                        label={
                          reduceMotion
                            ? "Motion off"
                            : paused
                              ? "Resume"
                              : "Pause"
                        }
                        disabled={reduceMotion}
                        action={() => pause(!paused)}
                      />
                    </View>
                  )}
                  {!editing && (
                    <Pressable
                      accessibilityLabel="All apps"
                      onPress={() => changePage("apps")}
                      style={{
                        alignSelf: "flex-end",
                        justifyContent: "center",
                        minHeight: 48,
                        marginTop: 10,
                      }}
                    >
                      <Text style={{ fontSize: 22, fontWeight: "300" }}>
                        all apps →
                      </Text>
                    </Pressable>
                  )}
                  {!editing && (
                    <Featured open={open} pin={pin} layout={layout} />
                  )}
                </>
              }
            />
          </ScrollView>
        }
      />
      {panel && (
        <View
          style={{
            backgroundColor: "#09192b",
            borderTopColor: colors.accentText,
            borderTopWidth: 2,
            maxHeight: "48%",
          }}
        >
          <ScrollView
            contentContainerStyle={{
              paddingVertical: 10,
              width: contentWidth,
              alignSelf: "center",
            }}
          >
            {panel === "edit" ? (
              <>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 10,
                    flexWrap: "wrap",
                  }}
                >
                  <Text style={{ flex: 1 }}>{active?.label ?? "Start"}</Text>
                  <Command
                    icon="resize"
                    label="Resize"
                    disabled={!current || linear}
                    action={resize}
                  />
                  <Command
                    icon="unpin"
                    label="Unpin"
                    disabled={!current}
                    action={() => edit({ type: "unpin", id: current.id })}
                  />
                </View>
                <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                  <Command
                    icon="pin"
                    label="Pin"
                    disabled={!available.length}
                    action={() => setPanel("pin")}
                  />
                  <Command
                    icon="earlier"
                    label="Earlier"
                    disabled={index <= 0}
                    action={() =>
                      edit({
                        type: "reorder",
                        id: current.id,
                        index: index - 1,
                      })
                    }
                  />
                  <Command
                    icon="later"
                    label="Later"
                    disabled={index < 0 || index === layout.length - 1}
                    action={() =>
                      edit({
                        type: "reorder",
                        id: current.id,
                        index: index + 1,
                      })
                    }
                  />
                  <Command
                    icon="undo"
                    label="Undo"
                    disabled={!editor.canUndo}
                    action={editor.undo}
                  />
                  <Command
                    icon="redo"
                    label="Redo"
                    disabled={!editor.canRedo}
                    action={editor.redo}
                  />
                  <Command
                    icon="reset"
                    label="Reset"
                    action={() => {
                      editor.reset();
                      select("people");
                    }}
                  />
                  <Command
                    icon="done"
                    label="Done"
                    action={() => setPanel(null)}
                  />
                </View>
              </>
            ) : (
              <>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <Text variant="title" accessibilityRole="header">
                    {panel === "pin" ? "pin tiles" : "Start color"}
                  </Text>
                  <Button
                    label="Close"
                    variant="subtle"
                    onPress={() => setPanel(null)}
                  />
                </View>
                {panel === "color" ? (
                  <Palette
                    choose={(accent) => {
                      save({ accent });
                      setPanel(null);
                    }}
                  />
                ) : (
                  available.map((tile) => (
                    <Pressable
                      key={tile.id}
                      onPress={() => pin(tile.id)}
                      style={{ justifyContent: "center" }}
                    >
                      <Text variant="lead">＋ {tile.label}</Text>
                    </Pressable>
                  ))
                )}
              </>
            )}
          </ScrollView>
        </View>
      )}
    </SafeAreaView>
  );
}
