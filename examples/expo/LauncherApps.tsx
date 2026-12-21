import { useEffect, useRef, useState } from "react";
import { View, ScrollView, PanResponder, StyleSheet } from "react-native";
import { Image } from "expo-image";
import {
  Checkbox,
  PhonePanorama,
  PhonePart,
  PhoneChange,
  profileTransition,
  threadTransition,
  PhoneScreen,
  PhonePage,
  usePhoneView,
  usePhoneModal,
  PhoneCommandBar,
  Pivot,
  Pressable,
  Text,
  TextBox,
  useNavigation,
  useTheme,
} from "@pane-ui/react-native";
import Svg, { Path, Circle, Text as SvgText } from "react-native-svg";
import { glyphPaths, type GlyphName } from "@pane-ui/react-native/icons";
import {
  routePoints,
  directory,
  streets,
  walk,
  type UtilityPage,
  calendarPeriod,
  shoppingList,
  views,
  type CalendarView,
  clockTime,
  conversations,
  contacts,
  weekdays,
  newRecord,
  type LocalRecord,
} from "./start-assets/launcher";
import { contactPortraits } from "./StartTiles";

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  entry: { justifyContent: "center", paddingVertical: 12 },
  centered: { alignItems: "center", justifyContent: "center" },
  sub: { fontSize: 15, fontWeight: "600", letterSpacing: 0.4 },
  title: {
    fontWeight: "300",
    fontSize: 44,
    letterSpacing: -1.4,
    marginBottom: 12,
  },
});
function Heading({ context, title }: { context: string; title: string }) {
  return (
    <>
      <PhonePart part="title">
        <Text style={styles.sub}>{context.toUpperCase()}</Text>
      </PhonePart>
      <PhonePart part="heading">
        <Text
          accessibilityRole="header"
          style={styles.title}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {title}
        </Text>
      </PhonePart>
    </>
  );
}
export function Icon({ name }: { name: GlyphName }) {
  const { colors } = useTheme();
  return (
    <Svg accessible={false} width={22} height={22} viewBox="0 0 256 256">
      <Path d={glyphPaths[name]} fill={colors.foreground} />
    </Svg>
  );
}
export function Calendar({
  rows,
  day,
  select,
}: {
  rows: LocalRecord[];
  day: Date;
  select: (date: Date) => void;
}) {
  const nav = useNavigation();
  const { colors } = useTheme();
  const [view, setView, turn] = usePhoneView<CalendarView>("month");
  const [menu, toggle] = useState(false);
  usePhoneModal(menu, () => toggle(false));
  const month = calendarPeriod(day, rows, view);
  function switchView(next: CalendarView) {
    toggle(false);
    setView(next);
  }
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  function choose(next: Date) {
    select(next);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }
  const move = (n: number) => choose(month.shift(n));
  const startHour = month.events.length
    ? new Date(month.events[0].when).getHours()
    : 8;
  useEffect(() => {
    scroll.current?.scrollTo({
      y: view === "day" ? startHour * 56 : 0,
      animated: false,
    });
  }, [startHour, day, view]);
  const swipe = PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) =>
      Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
    onPanResponderRelease: (_, g) => {
      if (Math.abs(g.dx) > 48) move(g.dx < 0 ? 1 : -1);
    },
  });
  return (
    <PhonePage {...turn} style={{ flex: 1 }}>
      <PhoneScreen
        scrollRef={scroll}
        header={
          <>
            <PhonePart part="title">
              <Text style={styles.sub}>{month.context.toUpperCase()}</Text>
            </PhonePart>
            <PhonePart part="heading" style={styles.row}>
              <PhoneChange
                style={{ flex: 1 }}
                key={view}
                value={month.period}
                effect="period"
              >
                <Text
                  style={styles.title}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  accessibilityRole="header"
                >
                  {month.title}
                </Text>
              </PhoneChange>
              <Pressable
                accessibilityLabel={"Previous " + view}
                style={styles.centered}
                onPress={() => move(-1)}
              >
                <Icon name="arrow-left" />
              </Pressable>
              <Pressable
                accessibilityLabel={"Next " + view}
                style={styles.centered}
                onPress={() => move(1)}
              >
                <Icon name="arrow-right" />
              </Pressable>
            </PhonePart>
          </>
        }
        bottom={
          <>
            {menu && (
              <PhoneChange
                appear
                effect="menu"
                value="views"
                style={{
                  marginHorizontal: -16,
                  paddingHorizontal: 16,
                  backgroundColor: colors.surface,
                }}
              >
                {views.map((v) => (
                  <Pressable
                    key={v}
                    accessibilityLabel={v}
                    accessibilityState={{ selected: v === view }}
                    onPress={() => switchView(v)}
                  >
                    <Text
                      variant="title"
                      tone={view === v ? "muted" : "foreground"}
                    >
                      {v}
                    </Text>
                  </Pressable>
                ))}
              </PhoneChange>
            )}
            <PhoneCommandBar
              commands={[
                {
                  label: "today",
                  icon: <Icon name="calendar-check" />,
                  onPress: () => choose(new Date()),
                },
                {
                  label: "new event",
                  icon: <Icon name="plus" />,
                  onPress: () => nav.navigate("edit:calendar"),
                },
                {
                  label: "Change view",
                  icon: <Icon name="calendar-dots" />,
                  onPress: () => toggle(!menu),
                },
              ]}
            />
          </>
        }
      >
        <PhonePart part="content">
          <PhoneChange
            key={view}
            value={month.period}
            effect="period"
            {...swipe.panHandlers}
          >
            {view === "day" ? (
              month.hours.map(({ hour, label, events }) => (
                <View
                  key={hour}
                  onLayout={
                    hour === startHour
                      ? (e) =>
                          scroll.current?.scrollTo({
                            y: e.nativeEvent.layout.y,
                            animated: false,
                          })
                      : undefined
                  }
                  style={{
                    minHeight: 56,
                    flexDirection: "row",
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderColor: colors.muted,
                  }}
                >
                  <Text
                    tone="muted"
                    style={{ width: 68, fontSize: 14, paddingTop: 6 }}
                  >
                    {label}
                  </Text>
                  <View
                    style={{
                      flex: 1,
                      borderLeftWidth: StyleSheet.hairlineWidth,
                      borderColor: colors.muted,
                    }}
                  >
                    {events.map((e) => (
                      <Pressable
                        key={e.id}
                        onPress={() => nav.navigate("edit:" + e.id)}
                        style={{ padding: 8, backgroundColor: colors.accent }}
                      >
                        <Text tone="onAccent">{e.title}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ))
            ) : view === "week" ? (
              <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                {month.week.map((cell, i) => (
                  <Pressable
                    key={cell.key}
                    accessibilityLabel={cell.label}
                    onPress={() => {
                      choose(cell.date);
                      switchView("day");
                    }}
                    style={{
                      width: "50%",
                      minHeight: 106,
                      borderWidth: StyleSheet.hairlineWidth,
                      borderColor: colors.muted,
                      padding: 8,
                    }}
                  >
                    <Text tone={cell.today ? "accentText" : "foreground"}>
                      {weekdays[i].toUpperCase()} {cell.date.getDate()}
                    </Text>
                    {!!cell.count && (
                      <Text tone="muted">
                        {cell.count === 1 ? "1 event" : cell.count + " events"}
                      </Text>
                    )}
                  </Pressable>
                ))}
                <Pressable
                  accessibilityLabel="Show month"
                  onPress={() => switchView("month")}
                  style={{ width: "50%", padding: 6 }}
                >
                  <Text style={{ fontSize: 12 }}>{month.month}</Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                    {month.cells.map((cell) => (
                      <Text
                        key={cell.key}
                        tone={cell.selected ? "accentText" : "muted"}
                        style={{ width: "14%", fontSize: 10, lineHeight: 12 }}
                      >
                        {cell.date.getDate()}
                      </Text>
                    ))}
                  </View>
                </Pressable>
              </View>
            ) : (
              <>
                <View style={{ flexDirection: "row", gap: 0, marginBottom: 6 }}>
                  {weekdays.map((label) => (
                    <Text
                      key={label}
                      tone="muted"
                      style={{ flex: 1, textAlign: "center", fontSize: 14 }}
                    >
                      {label}
                    </Text>
                  ))}
                </View>
                {Array.from({ length: month.cells.length / 7 }, (_, week) => (
                  <View
                    key={week}
                    style={{ flexDirection: "row", gap: 0, marginBottom: 0 }}
                  >
                    {month.cells.slice(week * 7, week * 7 + 7).map((cell) => (
                      <Pressable
                        key={cell.key}
                        accessibilityLabel={cell.label}
                        accessibilityState={{ selected: cell.selected }}
                        onPress={() => choose(cell.date)}
                        style={[
                          styles.centered,
                          {
                            minWidth: 0,
                            minHeight: 36,
                            flex: 1,
                            aspectRatio: 1,
                            maxHeight: 64,
                            backgroundColor: cell.selected
                              ? colors.accent
                              : "transparent",
                            borderColor: colors.muted,
                            borderWidth: StyleSheet.hairlineWidth,
                          },
                        ]}
                      >
                        <Text
                          tone={
                            cell.selected
                              ? "onAccent"
                              : cell.outside
                                ? "muted"
                                : "foreground"
                          }
                        >
                          {cell.date.getDate()}
                        </Text>
                        {cell.today && (
                          <View
                            style={{
                              position: "absolute",
                              left: 0,
                              top: 0,
                              borderTopWidth: 10,
                              borderRightWidth: 10,
                              borderTopColor: cell.selected
                                ? colors.onAccent
                                : colors.accent,
                              borderRightColor: "transparent",
                            }}
                          />
                        )}
                        {!!cell.count && (
                          <View
                            style={{
                              position: "absolute",
                              bottom: 3,
                              width: "40%",
                              height: 3,
                              backgroundColor: cell.selected
                                ? colors.onAccent
                                : colors.foreground,
                            }}
                          />
                        )}
                      </Pressable>
                    ))}
                  </View>
                ))}
              </>
            )}
          </PhoneChange>
        </PhonePart>
        {view === "month" && (
          <>
            <PhonePart>
              <Text
                tone="accentText"
                variant="title"
                style={{ marginVertical: 12 }}
              >
                {month.heading}
              </Text>
              {!month.events.length && <Text tone="muted">No events</Text>}
            </PhonePart>
            {month.events.map((event) => (
              <PhonePart key={event.id} itemId={event.id}>
                <Pressable
                  accessibilityLabel={event.title}
                  onPress={() =>
                    nav.navigate("edit:" + event.id, {
                      selectedId: event.id,
                    })
                  }
                  style={styles.row}
                >
                  <Text>
                    {new Date(event.when).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </Text>
                  <View
                    style={{
                      flex: 1,
                      borderLeftWidth: 4,
                      borderLeftColor: colors.accent,
                      paddingLeft: 10,
                    }}
                  >
                    <Text variant="lead">{event.title}</Text>
                    {event.text && <Text tone="muted">{event.text}</Text>}
                  </View>
                </Pressable>
              </PhonePart>
            ))}
          </>
        )}
      </PhoneScreen>
    </PhonePage>
  );
}

export function People({ width }: { width: number }) {
  const nav = useNavigation();
  const { colors } = useTheme();
  function contact(i: number) {
    nav.navigate("contact:" + i, {
      selectedId: contacts[i].name,
      transition: profileTransition,
    });
  }
  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 16 }}>
      <PhonePanorama
        title="people"
        style={{ flex: 1 }}
        items={[
          {
            id: "all",
            label: "all",
            children: directory.map(({ person: c, index: i }) => (
              <View key={c.name}>
                <PhonePart
                  style={[
                    styles.centered,
                    {
                      backgroundColor: colors.accent,
                      width: 48,
                      height: 48,
                      marginTop: 6,
                    },
                  ]}
                >
                  <Text variant="title" tone="onAccent">
                    {c.name[0].toLowerCase()}
                  </Text>
                </PhonePart>
                <Pressable
                  accessibilityLabel={c.name}
                  style={[styles.row, { paddingVertical: 6 }]}
                  onPress={() => contact(i)}
                >
                  <PhonePart>
                    <Image
                      alt=""
                      source={contactPortraits[i]}
                      style={{ width: 56, height: 56 }}
                    />
                  </PhonePart>
                  <PhonePart itemId={c.name}>
                    <Text variant="title">{c.name}</Text>
                  </PhonePart>
                </Pressable>
              </View>
            )),
          },
          {
            id: "together",
            label: "together",
            children: (
              <PhonePart
                part="content"
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                }}
              >
                {contacts.map((c, i) => (
                  <Pressable
                    key={c.name}
                    accessibilityLabel={c.name}
                    onPress={() => contact(i)}
                    style={{
                      width: i === 0 ? "100%" : "49%",
                      height: (width - 32) * (i === 0 ? 1 / 1.65 : 0.49),
                      marginBottom: 6,
                    }}
                  >
                    <Image
                      alt=""
                      source={contactPortraits[i]}
                      style={StyleSheet.absoluteFill}
                    />
                  </Pressable>
                ))}
              </PhonePart>
            ),
          },
          {
            id: "news",
            label: "what’s new",
            children: (
              <PhonePart part="content">
                <Text>Maya shared a photo.</Text>
                <Image
                  alt=""
                  source={require("./start-assets/coast.webp")}
                  style={{ width: "100%", aspectRatio: 1, marginTop: 12 }}
                />
              </PhonePart>
            ),
          },
        ]}
      />
    </ScrollView>
  );
}
export function Contact({
  index,
  rows,
}: {
  index: number;
  rows: LocalRecord[];
}) {
  const nav = useNavigation();
  const person = contacts[index];
  return (
    <PhoneScreen
      header={
        <PhonePart part="title">
          <Text style={styles.sub}>{person.name.toUpperCase()}</Text>
        </PhonePart>
      }
    >
      <PhonePart part="content">
        <Pivot
          variant="phone"
          items={[
            {
              id: "profile",
              label: "profile",
              children: (
                <>
                  <Image
                    alt=""
                    source={contactPortraits[index]}
                    style={{ width: "40%", aspectRatio: 1, marginVertical: 20 }}
                  />
                  <Pressable
                    accessibilityLabel="phone"
                    style={styles.entry}
                    onPress={() => nav.navigate("phone:" + person.number)}
                  >
                    <Text variant="title">call mobile</Text>
                    <Text tone="accentText">{person.number}</Text>
                  </Pressable>
                  <Pressable
                    accessibilityLabel="message"
                    style={styles.entry}
                    onPress={() => nav.navigate("chat:" + index)}
                  >
                    <Text variant="title">text+chat</Text>
                    <Text tone="accentText">SMS</Text>
                  </Pressable>
                </>
              ),
            },
            {
              id: "history",
              label: "history",
              children: (
                <Pressable
                  style={styles.entry}
                  onPress={() => nav.navigate("chat:" + index)}
                >
                  <Text variant="title">messages</Text>
                  <Text tone="muted">
                    {rows.find(
                      (r) =>
                        r.id.startsWith("chat/") && r.title === person.name,
                    )?.text ?? person.preview}
                  </Text>
                </Pressable>
              ),
            },
          ]}
        />
      </PhonePart>
    </PhoneScreen>
  );
}
export function Threads({
  rows,
  recipients = false,
}: {
  rows: LocalRecord[];
  recipients?: boolean;
}) {
  const nav = useNavigation();
  const [filter, search] = useState<string | null>(null);
  usePhoneModal(filter !== null, () => search(null));
  const list = conversations(rows).filter(
    ({ person, last }) =>
      !filter ||
      (person.name + " " + (last?.text ?? person.preview))
        .toLowerCase()
        .includes(filter.toLowerCase()),
  );
  return (
    <PhoneScreen
      header={
        <>
          <Heading
            context="messaging"
            title={recipients ? "new message" : "threads"}
          />
          {filter !== null && (
            <PhonePart>
              <TextBox
                accessibilityLabel="Search threads"
                placeholder="search threads"
                value={filter}
                onChangeText={search}
              />
            </PhonePart>
          )}
        </>
      }
      bottom={
        !recipients && (
          <PhoneCommandBar
            commands={[
              {
                label: "new message",
                icon: <Icon name="plus" />,
                onPress: () => nav.navigate("recipients"),
              },
              {
                label: filter === null ? "Search threads" : "Close search",
                icon: (
                  <Icon name={filter === null ? "magnifying-glass" : "x"} />
                ),
                onPress: () => search(filter === null ? "" : null),
              },
            ]}
          />
        )
      }
    >
      {!list.length && (
        <PhonePart>
          <Text>No matching threads</Text>
        </PhonePart>
      )}
      {list.map(({ person: c, index, last }) => (
        <Pressable
          key={c.name}
          accessibilityLabel={c.name}
          onPress={() =>
            nav.navigate("chat:" + index, {
              selectedId: c.name,
              transition: threadTransition,
            })
          }
          style={styles.entry}
        >
          <View style={styles.row}>
            <PhonePart itemId={c.name} style={{ flex: 1 }}>
              <Text variant="title">{c.name}</Text>
            </PhonePart>
            {last && !recipients && (
              <PhonePart>
                <Text variant="caption">{clockTime(last.when)}</Text>
              </PhonePart>
            )}
          </View>
          <PhonePart>
            <Text tone="muted" numberOfLines={2}>
              {recipients ? c.number : last?.text ?? c.preview}
            </Text>
          </PhonePart>
        </Pressable>
      ))}
    </PhoneScreen>
  );
}
export function Shopping({
  rows,
  save,
}: {
  rows: LocalRecord[];
  save: (item: LocalRecord) => void;
}) {
  const nav = useNavigation();
  const { colors } = useTheme();
  const [draft, setDraft] = useState("");
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const { items, status } = shoppingList(rows);
  function add() {
    if (!draft.trim()) return;
    save(newRecord("shopping", draft.trim()));
    setDraft("");
    scroll.current?.scrollTo({ y: 0, animated: false });
  }
  return (
    <PhoneScreen
      scrollRef={scroll}
      header={
        <>
          <PhonePart part="title">
            <Text
              accessibilityRole="header"
              style={styles.title}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              shopping list
            </Text>
          </PhonePart>
          <PhonePart part="heading">
            <Text
              accessibilityLiveRegion="polite"
              variant="lead"
              tone="accentText"
              style={{ marginBottom: 12 }}
            >
              {status}
            </Text>
          </PhonePart>
        </>
      }
      bottom={
        <PhonePart part="bar" style={[styles.row, { paddingTop: 10 }]}>
          <TextBox
            accessibilityLabel="New item"
            placeholder="add an item"
            style={{ flex: 1 }}
            value={draft}
            onChangeText={setDraft}
            returnKeyType="done"
            onSubmitEditing={add}
            submitBehavior="submit"
          />
          <Pressable
            accessibilityLabel="Add item"
            onPress={add}
            disabled={!draft.trim()}
            style={[
              styles.centered,
              {
                borderRadius: 24,
                borderWidth: 2,
                borderColor: colors.foreground,
              },
            ]}
          >
            <Icon name="plus" />
          </Pressable>
        </PhonePart>
      }
    >
      {items.map((item) => (
        <PhonePart
          key={item.id}
          itemId={item.id}
          style={[styles.row, { marginBottom: 10 }]}
        >
          <Checkbox
            label={item.title}
            checked={!item.enabled}
            onValueChange={(checked) => save({ ...item, enabled: !checked })}
            style={{ flex: 1 }}
            labelStyle={{
              fontWeight: "300",
              fontSize: 23,
              color: item.enabled ? colors.foreground : colors.muted,
              textDecorationLine: item.enabled ? "none" : "line-through",
            }}
          />
          <Pressable
            accessibilityLabel={"Edit " + item.title}
            style={styles.centered}
            onPress={() =>
              nav.navigate("edit:" + item.id, { selectedId: item.id })
            }
          >
            <Icon name="pencil-simple" />
          </Pressable>
        </PhonePart>
      ))}
    </PhoneScreen>
  );
}

export function Conversation({
  rows,
  index,
  save,
}: {
  rows: LocalRecord[];
  index: number;
  save: (item: LocalRecord) => void;
}) {
  const person = contacts[index];
  const [draft, setDraft] = useState("");
  const { colors } = useTheme();
  const send = () => {
    if (!draft.trim()) return;
    save(newRecord("chat", person.name, draft.trim()));
    setDraft("");
  };
  const bubbles = rows
    .filter((row) => row.title === person.name && row.id.startsWith("chat/"))
    .reverse();
  return (
    <PhoneScreen
      followEnd
      header={
        <PhonePart part="title">
          <Text
            accessibilityRole="header"
            style={[styles.sub, { marginBottom: 14 }]}
          >
            {person.name.toUpperCase()}
          </Text>
        </PhonePart>
      }
      bottom={
        <PhonePart part="bar" style={[styles.row, { paddingTop: 10 }]}>
          <TextBox
            accessibilityLabel="Message"
            placeholder="type a message"
            style={{ flex: 1 }}
            value={draft}
            onChangeText={setDraft}
            returnKeyType="send"
            onSubmitEditing={send}
            submitBehavior="submit"
          />
          <Pressable
            accessibilityLabel="send"
            onPress={send}
            disabled={!draft.trim()}
            style={[
              styles.centered,
              {
                borderRadius: 24,
                borderWidth: 2,
                borderColor: colors.foreground,
              },
            ]}
          >
            <Icon name="paper-plane-right" />
          </Pressable>
        </PhonePart>
      }
    >
      <PhonePart part="content">
        {[{ id: "first", text: person.preview }, ...bubbles].map(
          ({ id, text }, i) => {
            const fill = i === 0 ? colors.accent : colors.surface;
            return (
              <View
                key={id}
                style={{
                  maxWidth: "88%",
                  alignSelf: i === 0 ? "flex-start" : "flex-end",
                  backgroundColor: fill,
                  marginBottom: 18,
                  padding: 12,
                }}
              >
                <Text tone={i === 0 ? "onAccent" : "foreground"}>{text}</Text>
                {i > 0 && (
                  <Text
                    variant="caption"
                    tone="muted"
                    style={{ textAlign: "right" }}
                  >
                    {clockTime(bubbles[i - 1].when)}
                  </Text>
                )}
                <View
                  style={{
                    position: "absolute",
                    bottom: -9,
                    ...(i === 0
                      ? { left: 10, borderRightWidth: 10 }
                      : { right: 10, borderLeftWidth: 10 }),
                    borderColor: "transparent",
                    borderTopColor: fill,
                    borderTopWidth: 10,
                  }}
                />
              </View>
            );
          },
        )}
      </PhonePart>
    </PhoneScreen>
  );
}

export function Utilities({
  page,
  run,
}: {
  page: UtilityPage;
  run: (action: string) => void;
}) {
  const { colors } = useTheme();
  const { kind, info, list, description, commands } = page;
  return (
    <PhoneScreen
      header={<Heading context={page.context} title={page.heading} />}
      bottom={
        kind !== "games" &&
        commands.length > 0 && (
          <PhoneCommandBar
            commands={commands.map(({ label, action }) => ({
              label,
              icon: <Icon name={label.includes("Redeem") ? "check" : "plus"} />,
              onPress: () => run(action),
            }))}
          />
        )
      }
    >
      {description && (
        <PhonePart>
          <Text tone="muted" style={{ marginVertical: 10 }}>
            {description}
          </Text>
        </PhonePart>
      )}
      {page.sender && (
        <PhonePart>
          <Text variant="title" tone="accentText">
            {page.sender}
          </Text>
        </PhonePart>
      )}
      {["guide", "letter", "place"].includes(kind) && (
        <PhonePart>
          <Text style={{ fontSize: 21, lineHeight: 30, marginVertical: 12 }}>
            {info[0]}
          </Text>
        </PhonePart>
      )}
      {["maps", "place"].includes(kind) && (
        <PhonePart
          part="content"
          style={{
            backgroundColor: "#32373a",
            aspectRatio: 320 / 174,
            marginBottom: 12,
          }}
        >
          <Svg width="100%" height="100%" viewBox="0 0 320 174">
            <Path d="M0 31L51 80L71 174H0Z" fill="#137595" />
            <Path d="M216 0H320V81H216Z" fill="#307347" />
            <Path d={streets} fill="none" stroke="#999" strokeWidth={4} />
            <Path d={walk} fill="none" stroke="#fff" strokeWidth={9} />
            <Path d={walk} fill="none" stroke="#0055c0" strokeWidth={5} />
            {routePoints.map(([x, y], i) => (
              <Circle
                key={i}
                cx={x}
                cy={y}
                r={15}
                fill={i === page.index ? "#0064cd" : "#111"}
                stroke="#fff"
                strokeWidth={2}
              />
            ))}
            {routePoints.map(([x, y], i) => (
              <SvgText
                key={i}
                x={x}
                y={y + 6}
                textAnchor="middle"
                fontSize={16}
                fill="white"
              >
                {String(i + 1)}
              </SvgText>
            ))}
          </Svg>
        </PhonePart>
      )}
      {kind === "usage" && (
        <PhonePart style={{ gap: 10 }}>
          <Text
            style={{ fontSize: 68, fontWeight: "300" }}
            adjustsFontSizeToFit
            numberOfLines={1}
            tone="accentText"
          >
            {info[2].split(" ")[0]} KB
          </Text>
          <Text tone="muted">estimated on this device</Text>
          {info.slice(0, 2).map((line) => (
            <Text key={line}>{line}</Text>
          ))}
        </PhonePart>
      )}
      {kind === "wallet" && (
        <PhonePart
          style={{ backgroundColor: colors.accent, padding: 20, gap: 12 }}
        >
          <PhoneChange value={info[1]}>
            <Text variant="title" tone="onAccent">
              {info[1]}
            </Text>
          </PhoneChange>
          {[0, 5].map((offset) => (
            <View style={styles.row} key={offset}>
              {Array.from({ length: 5 }, (_, i) => (
                <View
                  key={i}
                  style={{
                    flex: 1,
                    aspectRatio: 1,
                    borderWidth: 2,
                    borderRadius: 60,
                    borderColor: colors.onAccent,
                    backgroundColor:
                      offset + i < parseInt(info[1], 10)
                        ? colors.onAccent
                        : "transparent",
                  }}
                />
              ))}
            </View>
          ))}
        </PhonePart>
      )}
      {kind === "games" && (
        <PhonePart style={styles.row}>
          {commands.map(({ label, action }, i) => (
            <Pressable
              key={label}
              accessibilityLabel={label}
              onPress={() => run(action)}
              style={{
                flex: 1,
                backgroundColor: i ? "#bb1d2b" : "#0055be",
                alignItems: "center",
                paddingVertical: 16,
              }}
            >
              <PhoneChange value={info[1].split(" — ")[i]}>
                <Text
                  style={{ color: "white", fontSize: 72, fontWeight: "300" }}
                  adjustsFontSizeToFit
                  numberOfLines={1}
                >
                  {info[1].split(" — ")[i]}
                </Text>
              </PhoneChange>
              <Text style={{ color: "white" }}>{i ? "red" : "blue"} +1</Text>
            </Pressable>
          ))}
        </PhonePart>
      )}
      {list.map(({ action, label, title, caption, preview, icon }, i) =>
        caption ? (
          <Pressable
            key={action}
            accessibilityLabel={label}
            onPress={() => run(action)}
            style={{ paddingVertical: 8 }}
          >
            <PhonePart itemId={action}>
              <Text tone="muted">{caption}</Text>
            </PhonePart>
            <PhonePart>
              <Text variant="title">{title}</Text>
              {!!preview && (
                <Text tone="muted" numberOfLines={2}>
                  {preview}
                </Text>
              )}
            </PhonePart>
          </Pressable>
        ) : (
          <PhonePart key={action} itemId={action}>
            <Pressable
              style={[styles.row, { paddingVertical: 8 }]}
              accessibilityLabel={label}
              onPress={() => run(action)}
            >
              {(icon || kind === "maps") && (
                <View
                  style={[
                    styles.centered,
                    { width: 44, height: 44, backgroundColor: colors.accent },
                  ]}
                >
                  {icon ? (
                    <Svg width={24} height={24} viewBox="0 0 256 256">
                      <Path fill={colors.onAccent} d={glyphPaths[icon]} />
                    </Svg>
                  ) : (
                    <Text tone="onAccent">{i + 1}</Text>
                  )}
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text variant="title">{title}</Text>
                {!!preview && (
                  <Text tone="muted" numberOfLines={2}>
                    {preview}
                  </Text>
                )}
              </View>
            </Pressable>
          </PhonePart>
        ),
      )}
    </PhoneScreen>
  );
}
