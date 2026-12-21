import { useRef } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import {
  Button,
  PhoneCommandBar,
  PhonePivot,
  PhonePart,
  PhoneScreen,
  Pressable,
  Text,
  useTheme,
} from "@pane-ui/react-native";
import {
  landscape,
  weatherSnapshot,
  useWeather,
  type WeatherProps,
} from "./start-assets/weather";
import { Icon } from "./LauncherApps";

function Sky({ sky }: { sky: Parameters<typeof landscape>[0] }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg
        accessible={false}
        width="100%"
        height="100%"
        viewBox="0 0 360 210"
        preserveAspectRatio="none"
      >
        {landscape(sky).map((layer, i) => (
          <Path key={i} {...layer} />
        ))}
      </Svg>
    </View>
  );
}

export function WeatherTile({
  rows,
  edge,
  tomorrow,
}: {
  rows: WeatherProps["rows"];
  edge: number;
  tomorrow?: boolean;
}) {
  const { city, temperature, forecast } = weatherSnapshot(rows);
  const day = forecast[tomorrow ? 1 : 0];
  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        { paddingHorizontal: edge * 0.05, paddingTop: edge * 0.04 },
      ]}
    >
      <Sky sky={day.sky} />
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[s.white, { fontSize: edge * 0.13 }]}
      >
        {tomorrow ? "Tomorrow" : city.name}
      </Text>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[
          s.white,
          { fontWeight: "300", fontSize: edge * 0.35, lineHeight: edge * 0.4 },
        ]}
      >
        {tomorrow ? day.high : temperature}°
      </Text>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[s.white, { fontSize: edge * 0.11 }]}
      >
        {tomorrow ? day.condition : "Sample"}
      </Text>
    </View>
  );
}

export function Weather(props: WeatherProps) {
  const w = useWeather(props);
  const { colors } = useTheme();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const top = () => scroll.current?.scrollTo({ y: 0, animated: false });
  const choose = (id: string) => {
    w.select(id);
    top();
  };
  const places = w.section === "places";
  return (
    <PhoneScreen
      scrollRef={scroll}
      header={
        <PhonePart part="title">
          <Text style={s.caption}>WEATHER · {w.city.name.toUpperCase()}</Text>
        </PhonePart>
      }
      bottom={
        <>
          {!places && (
            <View style={s.row}>
              <Text
                tone="muted"
                accessibilityLiveRegion="polite"
                style={{ flex: 1, fontSize: 15 }}
              >
                {w.status}
              </Text>
              {w.failed && <Button label="Retry" onPress={w.refresh} />}
            </View>
          )}
          <PhoneCommandBar
            commands={[
              {
                label: "places",
                icon: <Icon name="list" />,
                onPress: () => choose("places"),
              },
              {
                label: "refresh",
                icon: <Icon name="arrow-clockwise" />,
                onPress: w.refresh,
                disabled: places || w.busy || w.failed,
              },
            ]}
          />
        </>
      }
    >
      <PhonePivot
        value={w.section}
        onValueChange={choose}
        items={[
          {
            id: "now",
            label: "now",
            children: (
              <>
                <View style={{ padding: 14, marginBottom: 10 }}>
                  <Sky sky={w.today.sky} />
                  <Text style={s.report}>{w.city.name}</Text>
                  <Text
                    variant="display"
                    style={[s.white, { fontSize: 85, letterSpacing: -5 }]}
                  >
                    {w.temperature}°
                  </Text>
                  <Text style={s.report}>{w.today.condition}</Text>
                </View>
                {w.details.map(([label, value]) => (
                  <View key={label} style={s.row}>
                    <Text tone="muted" variant="lead">
                      {label}
                    </Text>
                    <Text style={s.value}>{value}</Text>
                  </View>
                ))}
              </>
            ),
          },
          {
            id: "forecast",
            label: "forecast",
            children: (
              <>
                <Text style={s.caption}>5 DAYS · HIGH / LOW °C</Text>
                {w.forecast.map((day) => (
                  <View key={day.label} style={[s.row, { minHeight: 64 }]}>
                    <View style={s.thumb}>
                      <Sky sky={day.sky} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text variant="lead">{day.label}</Text>
                      <Text tone="muted">{day.condition}</Text>
                    </View>
                    <Text style={s.value}>
                      {day.high}°{" "}
                      <Text tone="muted" style={s.value}>
                        {day.low}°
                      </Text>
                    </Text>
                  </View>
                ))}
              </>
            ),
          },
          {
            id: "places",
            label: "places",
            children: (
              <>
                <Text style={s.caption}>SAVED PLACES · SAMPLE DATA</Text>
                {w.saved.map((item) => (
                  <View key={item.id} style={s.row}>
                    <Pressable
                      style={s.place}
                      accessibilityLabel={"View " + item.name}
                      accessibilityState={{ selected: w.city === item }}
                      onPress={() => {
                        w.open(item);
                        top();
                      }}
                    >
                      <View style={s.thumb}>
                        <Sky sky={item.days[0][0]} />
                      </View>
                      <Text
                        style={[
                          s.name,
                          {
                            color:
                              w.city === item
                                ? colors.accentText
                                : colors.foreground,
                          },
                        ]}
                      >
                        {item.name}
                      </Text>
                    </Pressable>
                    {w.saved.length > 1 && (
                      <Pressable
                        style={s.remove}
                        accessibilityLabel={"Remove " + item.name}
                        onPress={() => w.remove(item)}
                      >
                        <Icon name="trash" />
                      </Pressable>
                    )}
                  </View>
                ))}
                {!!w.available.length && (
                  <Text style={[s.caption, { marginTop: 20 }]}>
                    ADD A PLACE
                  </Text>
                )}
                {w.available.map((item) => (
                  <Pressable
                    key={item.id}
                    style={s.place}
                    accessibilityLabel={"Add " + item.name}
                    onPress={() => {
                      w.open(item);
                      top();
                    }}
                  >
                    <Icon name="plus" />
                    <Text style={s.name}>{item.name}</Text>
                  </Pressable>
                ))}
              </>
            ),
          },
        ]}
      />
    </PhoneScreen>
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    minHeight: 44,
    paddingVertical: 4,
  },
  white: { color: "white" },
  report: {
    color: "white",
    fontSize: 24,
    textShadowColor: "#00132a",
    textShadowRadius: 4,
  },
  caption: { fontSize: 15, fontWeight: "600", letterSpacing: 0.4 },
  value: { fontSize: 23, fontWeight: "300" },
  name: { flexShrink: 1, fontSize: 21 },
  place: {
    flexGrow: 1,
    flexShrink: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 52,
  },
  thumb: { width: 50, height: 40 },
  remove: {
    alignItems: "center",
    justifyContent: "center",
    width: 48,
    height: 48,
  },
});
