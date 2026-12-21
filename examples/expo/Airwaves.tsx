import {
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type Ref,
} from "react";
import {
  AccessibilityInfo,
  AppState,
  BackHandler,
  View,
  useWindowDimensions,
} from "react-native";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import Storage from "@react-native-async-storage/async-storage";
import {
  Button,
  ContinuumTitle,
  PhonePart,
  Pressable,
  Stack,
  Text,
  TileHub,
} from "@pane-ui/react-native";
import { Scene, type Station } from "./StationArt";

const stations = {
  coast: {
    name: "pacific dusk",
    voices: "surf · sea spray · glass",
    source: require("./start-assets/coast.wav"),
  },
  forest: {
    name: "cedar rain",
    voices: "wind · rain · chimes",
    source: require("./start-assets/forest.wav"),
  },
  train: {
    name: "night train",
    voices: "engine · tracks · keys",
    source: require("./start-assets/train.wav"),
  },
  orbit: {
    name: "low orbit",
    voices: "drift · static · halo",
    source: require("./start-assets/orbit.wav"),
  },
};
const ids = Object.keys(stations) as Station[];
const grid = ids.map((id) => ({ id, span: { columns: 2, rows: 2 } }));
const savedKey = "pane-ui-airwaves-favorites-v1";

type ButtonNode = ComponentRef<typeof Pressable>;

function Player({
  backRef,
  station,
  saved,
  toggle,
  back,
  active,
}: {
  backRef: Ref<ButtonNode>;
  station: Station;
  saved: boolean;
  toggle: () => void;
  back: () => void;
  active: boolean;
}) {
  const { name, voices, source } = stations[station];
  const player = useAudioPlayer(source);
  const { playing, isLoaded, error } = useAudioPlayerStatus(player);
  useEffect(() => {
    if (!active) {
      player.pause();
      return;
    }
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") player.pause();
    });
    return () => subscription.remove();
  }, [active, player]);
  return (
    <Stack>
      <Pressable
        ref={backRef}
        accessibilityLabel="Back to stations"
        onPress={back}
        style={{ justifyContent: "center" }}
      >
        <Text variant="lead">← stations</Text>
      </Pressable>
      <View style={{ aspectRatio: 1.55 }}>
        <Scene station={station} />
      </View>
      <Stack gap="tight">
        <View style={{ overflow: "hidden" }}>
          <ContinuumTitle variant="metric" accessibilityRole="header">
            {name}
          </ContinuumTitle>
        </View>
        <Text tone="muted">{voices}</Text>
      </Stack>
      <Button
        label={(playing ? "Pause " : "Play ") + name}
        disabled={!isLoaded || !active}
        onPress={() => {
          if (playing) player.pause();
          else {
            player.loop = true;
            player.play();
          }
        }}
      />
      {!!error && (
        <Text accessibilityRole="alert">
          Audio unavailable. Reopen the station to try again.
        </Text>
      )}
      <Button
        variant="subtle"
        label={saved ? "Remove " + name + " from saved" : "Save " + name}
        accessibilityState={{ selected: saved }}
        onPress={toggle}
      />
    </Stack>
  );
}

export function Airwaves({
  embedded = false,
  homeLabel = "Back to Start",
  home,
  width,
  onHandoff,
}: {
  embedded?: boolean;
  homeLabel?: string;
  home: () => void;
  width: number;
  onHandoff?: (id: string | null) => void;
}) {
  const buttons = useRef(new Map<string, ButtonNode>());
  const backRef = useRef<ButtonNode>(null);
  const origin = useRef<string | null>(null);
  const [handedOff, settle] = useState<{ id: string | null }>();
  const [station, select] = useState<string | null>(null);
  useEffect(() => {
    if (!handedOff || handedOff.id !== station) return;
    const frame = requestAnimationFrame(() => {
      const node = station
        ? backRef.current
        : buttons.current.get(origin.current ?? "");
      if (node) AccessibilityInfo.sendAccessibilityEvent(node, "focus");
    });
    return () => cancelAnimationFrame(frame);
  }, [handedOff, station]);
  const [saved, setSaved] = useState<Station[] | null>(null);
  const [warning, warn] = useState(false);
  const { fontScale } = useWindowDimensions();
  const columns = width < 300 || fontScale > 1.3 ? 2 : 4;
  useEffect(() => {
    let mounted = true;
    Storage.getItem(savedKey)
      .then((raw) => {
        const data: unknown = JSON.parse(raw ?? "[]");
        if (!Array.isArray(data)) throw new Error("Invalid favorites");
        if (mounted) setSaved(ids.filter((id) => data.includes(id)));
      })
      .catch(() => {
        if (mounted) {
          setSaved([]);
          warn(true);
        }
      });
    return () => {
      mounted = false;
    };
  }, []);
  useEffect(() => {
    if (!station) return;
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        select(null);
        return true;
      },
    );
    return () => subscription.remove();
  }, [station]);
  // Keep the launch title and station tiles measurable from the first
  // layout. Only the saved count and hearts depend on local storage.
  if (!embedded && !saved) return <Text>Loading stations…</Text>;
  function toggle(id: Station) {
    if (!saved) return;
    const next = saved.includes(id)
      ? saved.filter((s) => s !== id)
      : [...saved, id];
    setSaved(next);
    Storage.setItem(savedKey, JSON.stringify(next)).catch(() => warn(true));
  }
  return (
    <Stack>
      {warning && (
        <Text accessibilityRole="alert">
          Saved stations may only last for this session.
        </Text>
      )}
      <TileHub
        titleTransition="drop"
        selectedLast
        width={width}
        layout={grid}
        columns={columns}
        value={station}
        onValueChange={select}
        onHandoff={(id) => {
          if (id) origin.current = id;
          onHandoff?.(id);
          settle({ id });
        }}
        header={
          <View style={{ marginBottom: 18 }}>
            {!embedded && (
              <Pressable
                accessibilityLabel={homeLabel}
                onPress={home}
                style={{ justifyContent: "center" }}
              >
                <Text variant="lead">← Start</Text>
              </Pressable>
            )}
            <PhonePart part="title">
              <ContinuumTitle variant="display" accessibilityRole="header">
                {embedded ? "music" : "airwaves"}
              </ContinuumTitle>
            </PhonePart>
            <PhonePart
              part="heading"
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                justifyContent: "space-between",
                gap: 8,
                marginTop: 10,
              }}
            >
              <Text variant="lead">stations</Text>
              <Text tone="accentText" accessibilityLiveRegion="polite">
                {saved ? saved.length + " saved" : "Loading…"}
              </Text>
            </PhonePart>
          </View>
        }
        renderTile={({ id }, _, { open }) => {
          const key = id as Station;
          const { name } = stations[key];
          return (
            <PhonePart part="content" style={{ flex: 1 }}>
              <Pressable
                disabled={!saved}
                ref={(node) => {
                  if (node) buttons.current.set(id, node);
                  else buttons.current.delete(id);
                }}
                onPress={open}
                accessibilityLabel={name}
                accessibilityValue={{
                  text: saved?.includes(key) ? "Saved" : "Not saved",
                }}
                style={{ flex: 1, overflow: "hidden" }}
              >
                <View style={{ flex: 1 }} pointerEvents="none">
                  <Scene station={key} />
                </View>
                <View
                  style={{
                    backgroundColor: "#081727",
                    flexDirection: "row",
                    alignItems: "center",
                    padding: 10,
                  }}
                >
                  <ContinuumTitle tone="onAccent" style={{ flex: 1 }}>
                    {name}
                  </ContinuumTitle>
                  {saved?.includes(key) && <Text tone="onAccent">♥</Text>}
                </View>
              </Pressable>
            </PhonePart>
          );
        }}
        renderDetail={(id, { back, active }) => (
          <Player
            backRef={backRef}
            station={id as Station}
            active={active}
            back={back}
            saved={!!saved?.includes(id as Station)}
            toggle={() => toggle(id as Station)}
          />
        )}
      />
    </Stack>
  );
}
