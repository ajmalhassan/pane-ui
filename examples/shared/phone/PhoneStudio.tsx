"use client";
import { type ReactNode, useState } from "react";
import {
  PhoneFrame,
  PhoneIcon,
  PhonePanorama,
  PhonePart,
  SettingsPage,
  Gallery,
  PhoneStart,
  Pressable,
  DatePicker,
  TimePicker,
  ListPicker,
  MessageBox,
  Button,
  TextBox,
  ToggleSwitch,
  AccentPicker,
  type PhoneAccent,
  type IconName,
  type PhoneNavigation,
  type StartSurfaceProps,
} from "@pane-ui/react/phone";
import { Landscape, Portrait } from "./PhoneIcons";
import s from "./studio.module.css";

const routes: [string, IconName][] = [
  ["messaging", "messages"],
  ["people", "people"],
  ["photos", "photos"],
  ["calendar", "add"],
  ["settings", "settings"],
];
const friends = ["Maya Chen", "Sam Rivera", "Aisha Patel"];
const samples = ["Coffee at four?", "I found the old Nokia.", "That sunset!"];
const pictures = ["mountains", "coast", "dunes", "forest"];
const scenes = pictures.map((label, index) => ({ label, id: label, index }));
const albums = [
  { id: "camera", label: "camera roll", items: scenes },
  { id: "saved", label: "saved pictures", items: [scenes[2], scenes[1]] },
];
const frequencies = [
  "once",
  "every day",
  "weekdays",
  "weekends",
  "weekly",
  "monthly",
].map((value) => ({ value, label: value }));
function Start({
  nav,
  presence,
}: {
  nav: PhoneNavigation;
  presence: StartSurfaceProps;
}) {
  return (
    <PhoneStart
      {...presence}
      className={s.tiles}
      items={routes.map(([id, icon]) => ({
        id,
        size: id === "photos" ? "wide" : "small",
        content: (
          <Pressable
            className={s.tile}
            aria-label={"Open " + id}
            onClick={() => nav.navigate(id, { selectedId: id })}
          >
            {id === "photos" ? (
              <Landscape />
            ) : id === "people" ? (
              <div className={s.faces}>
                {[0, 1, 2, 3].map((i) => (
                  <Portrait index={i} key={i} />
                ))}
              </div>
            ) : id === "calendar" ? (
              <strong>16</strong>
            ) : (
              <PhoneIcon name={icon} />
            )}
            <span>{id}</span>
          </Pressable>
        ),
      }))}
    />
  );
}
function Threads({ nav }: { nav: PhoneNavigation }) {
  const [draft, set] = useState("");
  return (
    <section className={s.list}>
      <PhonePart part="title" className={s.context}>
        messaging
      </PhonePart>
      <h2 data-phone-part="heading">threads</h2>
      {friends.map((name, i) => (
        <PhonePart key={name} itemId={name}>
          <Pressable
            className={s.row}
            onClick={() =>
              nav.navigate(name, { selectedId: name, continuum: true })
            }
          >
            <span data-phone-label="">{name}</span>
            <small>{samples[i]}</small>
          </Pressable>
        </PhonePart>
      ))}
      <PhonePart part="content">
        <TextBox
          aria-label="New message draft"
          placeholder="new message"
          value={draft}
          onChange={(e) => set(e.target.value)}
        />
      </PhonePart>
    </section>
  );
}
function Calendar() {
  const [when, setWhen] = useState(() => new Date(2026, 11, 16, 9, 41));
  const [repeat, setRepeat] = useState("once");
  const [open, setOpen] = useState(false);
  return (
    <SettingsPage title="calendar">
      <PhonePart>
        <DatePicker label="Date" value={when} onValueChange={setWhen} />
      </PhonePart>
      <PhonePart>
        <TimePicker label="Time" value={when} onValueChange={setWhen} />
      </PhonePart>
      <PhonePart>
        <ListPicker
          label="Repeat"
          value={repeat}
          options={frequencies}
          onValueChange={setRepeat}
        />
      </PhonePart>
      <PhonePart>
        <Button onClick={() => setOpen(true)}>preview reminder</Button>
      </PhonePart>
      <MessageBox
        title="Reminder"
        message={when.toLocaleString("en-US") + " · " + repeat}
        open={open}
        onDismiss={() => setOpen(false)}
      />
    </SettingsPage>
  );
}
export function PhoneStudio({ children }: { children?: ReactNode }) {
  const [accent, setAccent] = useState<PhoneAccent>("cobalt");
  const [light, setLight] = useState(false);
  const [version, setVersion] = useState<"8.1" | "8.0">("8.1");
  const [speed, setSpeed] = useState(1);
  return (
    <main className={s.studio} id="main">
      <section className={s.notes}>
        <p className={s.kicker}>PANE UI &nbsp; / &nbsp; PHONE SDK</p>
        <h1>Start here.</h1>
        <p>
          Open Messaging and watch the title lead the threads. Leave a draft,
          open a conversation and press Back.
        </p>
        <p>
          Swipe through People, browse Photos or spin the date and time wheels
          in Calendar. Settings changes the whole phone.
        </p>
        <fieldset className={s.rate}>
          <legend>Launch speed</legend>
          {[1, 0.5, 0.25, 0].map((rate) => (
            <button
              key={rate}
              aria-pressed={speed === rate}
              onClick={() => setSpeed(rate)}
            >
              {rate === 0 ? "off" : rate + "×"}
            </button>
          ))}
        </fieldset>
        <fieldset className={s.rate}>
          <legend>Motion profile</legend>
          {(["8.1", "8.0"] as const).map((v) => (
            <button
              key={v}
              aria-pressed={version === v}
              onClick={() => setVersion(v)}
            >
              WP {v}
            </button>
          ))}
        </fieldset>
        {children}
      </section>
      <section className={s.device} aria-label="SDK playground">
        <PhoneFrame
          initialRoute="start"
          accent={accent}
          mode={light ? "light" : "dark"}
          version={version}
          speed={speed}
          status={
            <div className={s.tray}>
              <span>
                <PhoneIcon name="signal" />
                <PhoneIcon name="wifi" />
              </span>
              9:41
            </div>
          }
          renderStart={(nav, presence) => (
            <Start nav={nav} presence={presence} />
          )}
          preset={(route) =>
            route === "people"
              ? "hub"
              : friends.includes(route)
                ? "drop"
                : route === "calendar"
                  ? "sheet"
                  : "auto"
          }
          render={(route, nav) => {
            switch (route) {
              case "messaging":
                return <Threads nav={nav} />;
              case "calendar":
                return <Calendar />;
              case "settings":
                return (
                  <SettingsPage title="settings">
                    <PhonePart>
                      <ToggleSwitch
                        label="Light background"
                        checked={light}
                        onChange={(e) => setLight(e.target.checked)}
                      />
                    </PhonePart>
                    <PhonePart>
                      <AccentPicker value={accent} onValueChange={setAccent} />
                    </PhonePart>
                  </SettingsPage>
                );
              case "people":
                return (
                  <PhonePanorama
                    title="people"
                    items={[
                      {
                        id: "all",
                        label: "all",
                        children: friends.map((name, i) => (
                          <Pressable
                            key={name}
                            className={s.contact}
                            onClick={() => nav.navigate(name)}
                          >
                            <Portrait index={i} />
                            {name}
                          </Pressable>
                        )),
                      },
                      {
                        id: "friends",
                        label: "together",
                        children: (
                          <div className={s.friends}>
                            {[1, 0, 3, 2].map((i) => (
                              <Portrait key={i} index={i} />
                            ))}
                          </div>
                        ),
                      },
                      {
                        id: "news",
                        label: "what’s new",
                        children: (
                          <>
                            <p>{friends[2]} shared a photo</p>
                            <Landscape variant={1} />
                          </>
                        ),
                      },
                    ]}
                  />
                );
              case "photos":
                return (
                  <Gallery
                    albums={albums}
                    sections={[
                      {
                        id: "recent",
                        label: "recent",
                        items: [...scenes].reverse(),
                      },
                    ]}
                    renderImage={(photo) => <Landscape variant={photo.index} />}
                  />
                );
              default:
                return (
                  <div className={s.list}>
                    <h2 data-phone-part="title">{route}</h2>
                    <PhonePart part="content">
                      <p className={s.bubble}>
                        {samples[friends.indexOf(route)]}
                      </p>
                      <TextBox aria-label="Reply" placeholder="type a reply" />
                    </PhonePart>
                  </div>
                );
            }
          }}
        />
      </section>
    </main>
  );
}
