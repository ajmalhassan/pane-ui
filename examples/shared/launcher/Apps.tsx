"use client";
import { useEffect, useState, useRef, type ReactNode } from "react";
import {
  Button,
  PhoneScreen,
  PhoneCommandBar,
  PhonePivot,
  usePhoneModal,
  DatePicker,
  TimePicker,
  PhonePart,
  PhonePage,
  PhoneChange,
  profileTransition,
  threadTransition,
  PhonePanorama,
  Gallery,
  ToggleSwitch,
  TextBox,
  type PhoneNavigation,
} from "@pane-ui/react/phone";
import { Checkbox } from "@pane-ui/react";
import { Glyph } from "@pane-ui/react/icons";
import { Portrait, Scene } from "./Artwork";

import {
  editorFields,
  eventStart,
  directory,
  alarmOrder,
  shoppingList,
  calculate,
  readout,
  conversations,
  clockTime,
  utilityPage,
  routePoints,
  streets,
  walk,
  stamps,
  perform,
  keys,
  newRecord,
  contacts,
  type LocalRecord,
} from "./model";
import { Weather } from "./WeatherApp";
import { Calendar } from "./Calendar";
import s from "./launcher.module.css";
export interface Store {
  day: Date;
  selectDay: (date: Date) => void;
  rows: LocalRecord[];
  save: (item: LocalRecord) => void;
  remove: (id: string) => void;
}
function Page({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <section className={s.app}>
      {subtitle && (
        <PhonePart part="title" className={s.context}>
          {subtitle}
        </PhonePart>
      )}
      <h2 data-phone-part={subtitle ? "heading" : "title"}>{title}</h2>
      {children}
    </section>
  );
}
function Calculator() {
  const [line, set] = useState<string[]>([]);
  const result = readout(calculate(line));
  return (
    <PhoneScreen
      className={s.screen}
      bottom={
        <div className={s.calcPad}>
          <output
            aria-label="Result"
            className={s.result}
            style={{
              fontSize:
                "min(76px," + Math.min(21, 154 / result.length) + "cqi)",
            }}
            data-phone-part="content"
          >
            {result}
          </output>
          {Array.from({ length: 6 }, (_, n) => (
            <PhonePart key={n} className={s.keys}>
              {keys.slice(n * 4, n * 4 + 4).map((k) => (
                <button
                  type="button"
                  key={k}
                  data-key={k}
                  onClick={() => set([...line, k])}
                >
                  {k}
                </button>
              ))}
            </PhonePart>
          ))}
        </div>
      }
    />
  );
}
function Organizer({
  kind,
  nav,
  store,
}: {
  kind: string;
  nav: PhoneNavigation;
  store: Store;
}) {
  const list = store.rows.filter((r) => r.id.startsWith(kind + "/"));
  if (kind !== "notes") list.sort(alarmOrder);
  return (
    <PhoneScreen
      className={s.screen}
      header={<h2 data-phone-part="title">{kind}</h2>}
      bottom={
        <PhoneCommandBar
          commands={[
            {
              label: "new " + editorFields[kind].noun,
              icon: <Glyph name="plus" />,
              onPress: () => nav.navigate("edit:" + kind),
            },
          ]}
        />
      }
    >
      {kind === "alarms" && (
        <p data-phone-part="row">
          Local reminders while this launcher is open.
        </p>
      )}
      {!list.length && (
        <PhonePart>
          <p>No {editorFields[kind].noun}s yet</p>
        </PhonePart>
      )}
      {list.map((item) => (
        <PhonePart key={item.id} itemId={item.id}>
          <button
            type="button"
            className={s.row}
            onClick={() =>
              nav.navigate("edit:" + item.id, {
                selectedId: item.id,
                continuum: true,
              })
            }
          >
            <span data-phone-label="">
              {kind === "alarms" ? clockTime(item.when) : item.title}
            </span>
            <small className={s.preview}>
              {kind === "alarms" ? item.title : item.text}
            </small>
          </button>
          {kind === "alarms" && (
            <ToggleSwitch
              label={"Enable " + item.title}
              checked={item.enabled}
              onChange={() => store.save({ ...item, enabled: !item.enabled })}
            />
          )}
        </PhonePart>
      ))}
    </PhoneScreen>
  );
}
function Shopping({ store, nav }: { store: Store; nav: PhoneNavigation }) {
  const { items, status } = shoppingList(store.rows);
  const [draft, setDraft] = useState("");
  const scroll = useRef<HTMLDivElement>(null);
  return (
    <PhoneScreen
      className={s.screen}
      scrollRef={scroll}
      header={
        <>
          <h2 data-phone-part="title">shopping list</h2>
          <PhonePart part="heading" role="status" className={s.shoppingStatus}>
            {status}
          </PhonePart>
        </>
      }
      bottom={
        <PhonePart part="bar" className={s.chat}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (!draft.trim()) return;
              store.save(newRecord("shopping", draft.trim()));
              setDraft("");
              scroll.current?.scrollTo(0, 0);
              event.currentTarget
                .querySelector("input")
                ?.focus({ preventScroll: true });
            }}
          >
            <TextBox
              aria-label="New item"
              placeholder="add an item"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <Button
              type="submit"
              aria-label="Add item"
              disabled={!draft.trim()}
            >
              <Glyph name="plus" />
            </Button>
          </form>
        </PhonePart>
      }
    >
      {items.map((item) => (
        <PhonePart key={item.id} itemId={item.id} className={s.grocery}>
          <Checkbox
            label={
              <span data-phone-label="">
                {item.enabled ? item.title : <s>{item.title}</s>}
              </span>
            }
            checked={!item.enabled}
            onChange={() => store.save({ ...item, enabled: !item.enabled })}
          />
          <button
            type="button"
            aria-label={"Edit " + item.title}
            onClick={() =>
              nav.navigate("edit:" + item.id, { selectedId: item.id })
            }
          >
            <Glyph name="pencil-simple" />
          </button>
        </PhonePart>
      ))}
    </PhoneScreen>
  );
}

function Editor({
  id,
  store,
  nav,
}: {
  id: string;
  store: Store;
  nav: PhoneNavigation;
}) {
  const kind = id.split("/")[0];
  const fields = editorFields[kind];
  const existing = store.rows.find((r) => r.id === id);
  const [draft, set] = useState(
    () =>
      existing ??
      newRecord(
        kind,
        "",
        "",
        kind === "calendar" ? eventStart(store.day) : Date.now() + 3600000,
      ),
  );
  const date = new Date(draft.when);
  function change(d: Date) {
    set({ ...draft, when: d.getTime() });
  }
  return (
    <PhoneScreen
      className={s.screen}
      header={
        <h2 data-phone-part="title">
          {existing ? "edit " : "new "}
          {fields.noun}
        </h2>
      }
      bottom={
        <PhoneCommandBar
          commands={[
            {
              label: "save",
              icon: <Glyph name="floppy-disk" />,
              disabled: !draft.title.trim(),
              onPress: () => {
                store.save({ ...draft, title: draft.title.trim() });
                nav.back();
              },
            },
            ...(existing
              ? [
                  {
                    label: "delete",
                    icon: <Glyph name="trash" />,
                    onPress: () => {
                      store.remove(existing.id);
                      nav.back();
                    },
                  },
                ]
              : []),
          ]}
        />
      }
    >
      <PhonePart>
        <TextBox
          aria-label="Title"
          value={draft.title}
          placeholder="title"
          onChange={(e) => set({ ...draft, title: e.target.value })}
        />
      </PhonePart>
      {fields.date && (
        <PhonePart>
          <DatePicker label="Date" value={date} onValueChange={change} />
        </PhonePart>
      )}
      {fields.time && (
        <PhonePart>
          <TimePicker label="Time" value={date} onValueChange={change} />
        </PhonePart>
      )}
      {fields.body && (
        <PhonePart>
          <textarea
            aria-label="Details"
            rows={6}
            placeholder="details"
            value={draft.text}
            onChange={(e) => set({ ...draft, text: e.target.value })}
          />
        </PhonePart>
      )}
    </PhoneScreen>
  );
}
function Camera({ store, nav }: { store: Store; nav: PhoneNavigation }) {
  const [scene, setScene] = useState(0);
  const [message, setMessage] = useState("Sample scene");
  const [stream, setStream] = useState<MediaStream | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const requested = useRef({ generation: 0 }).current;
  const number = store.rows.filter((r) => r.id.startsWith("shot/")).length + 1;
  useEffect(() => {
    if (!nav.active) {
      requested.generation++;
      setStream(null);
    }
    return () => {
      requested.generation++;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [stream, nav.active, requested]);
  useEffect(() => {
    if (video.current) video.current.srcObject = stream;
  }, [stream]);
  async function enable() {
    if (stream) {
      setStream(null);
      setMessage("Sample scene");
      return;
    }
    const token = ++requested.generation;
    try {
      const input = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      if (requested.generation !== token) {
        input.getTracks().forEach((t) => t.stop());
        return;
      }
      setStream(input);
      setMessage("Camera on · saves locally");
    } catch {
      setMessage("Camera unavailable · using a sample scene");
    }
  }
  function snap() {
    let image = String(scene);
    if (stream) {
      const v = video.current;
      if (!v?.videoWidth) return;
      const canvas = document.createElement("canvas");
      canvas.width = 640;
      canvas.height = Math.round((640 * v.videoHeight) / v.videoWidth);
      canvas.getContext("2d")?.drawImage(v, 0, 0, canvas.width, canvas.height);
      image = canvas.toDataURL("image/jpeg", 0.77);
    }
    store.save(newRecord("shot", "snapshot " + number, image));
    setMessage("Saved snapshot " + number);
    setScene((scene + 1) % 4);
  }
  return (
    <PhoneScreen
      className={s.screen}
      header={<h2 data-phone-part="title">camera</h2>}
      bottom={
        <PhonePart part="bar" className={s.cameraBar}>
          <p role="status">{message}</p>
          <PhoneCommandBar
            commands={[
              {
                label: "camera roll",
                icon: <Glyph name="image" />,
                onPress: () => nav.navigate("photos"),
              },
              {
                label: "Take photo",
                icon: <Glyph name="camera" />,
                onPress: snap,
              },
              ...(!stream
                ? [
                    {
                      label: "next scene",
                      icon: <Glyph name="skip-forward" />,
                      onPress: () => setScene((scene + 1) % 4),
                    },
                  ]
                : []),
              {
                label: stream ? "stop camera" : "use camera",
                icon: <Glyph name="camera-rotate" />,
                onPress: enable,
              },
            ]}
          />
        </PhonePart>
      }
    >
      <PhonePart className={s.viewfinder}>
        <PhoneChange effect="fade" value={scene} className={s.viewfinder}>
          {stream ? (
            <video muted autoPlay playsInline ref={video} />
          ) : (
            <Scene variant={scene} />
          )}
        </PhoneChange>
      </PhonePart>
    </PhoneScreen>
  );
}
function Photos({ store }: { store: Store }) {
  const shots = store.rows
    .filter((r) => r.id.startsWith("shot/"))
    .map((r) => ({ id: r.id, label: r.title, image: r.text }));
  const pics = ["coast", "football", "portrait", "friends"].map((label, i) => ({
    id: label,
    label,
    image: String(i),
  }));
  const portraits = contacts.map((person, i) => ({
    id: "person" + i,
    label: person.name,
    image: "person" + i,
  }));
  const all = [...shots, ...pics, ...portraits];
  return (
    <Gallery
      immersive
      albums={[
        { id: "roll", label: "camera roll", items: all },
        { id: "saved", label: "saved pictures", items: pics.slice(1) },
        { id: "faces", label: "people", items: portraits },
      ]}
      sections={[
        { id: "recent", label: "recent", items: all.slice(0, 6) },
        { id: "all", label: "all", items: all },
      ]}
      renderImage={(p) =>
        p.image.startsWith("person") ? (
          <Portrait index={Number(p.image.slice(6))} />
        ) : p.image.startsWith("data:image/jpeg;base64,") ? (
          // JPEGs stay on device. These are local data URLs.
          // eslint-disable-next-line @next/next/no-img-element
          <img alt={p.label} src={p.image} />
        ) : (
          <Scene variant={Number(p.image)} />
        )
      }
    />
  );
}
function Music({ active, store }: { active: boolean; store: Store }) {
  const names = ["dawn", "coast", "after dark"];
  const [track, setTrack] = useState(() =>
    Math.max(
      0,
      names.findIndex(
        (name) => name === store.rows.find((r) => r.id === "music/last")?.title,
      ),
    ),
  );
  const [playing, setPlaying] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  useEffect(() => {
    if (!active) setPlaying(false);
    if (!playing || !active) return;
    const ctx = audio.current;
    if (!ctx) return;
    const output = ctx.createGain();
    output.connect(ctx.destination);
    output.gain.value = 0.12;
    let index = 0;
    const play = () => {
      const tone = ctx.createOscillator(),
        gain = ctx.createGain(),
        now = ctx.currentTime;
      tone.frequency.value =
        [220, 164.81, 146.83][track] *
        [1, 1.5, 2, 1.25, 1, 2.25, 1.5, 2][index++ % 8];
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.55, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
      tone.connect(gain).connect(output);
      tone.start();
      tone.stop(now + 1.5);
    };
    play();
    const id = setInterval(play, [420, 540, 620][track]);
    return () => {
      clearInterval(id);
      output.disconnect();
    };
  }, [active, playing, track]);
  useEffect(
    () => () => {
      void audio.current?.close();
    },
    [],
  );
  function changeTrack(index: number) {
    setTrack(index);
    if (playing)
      store.save({ ...newRecord("music", names[index]), id: "music/last" });
  }
  function toggle() {
    if (!audio.current) audio.current = new AudioContext();
    void audio.current.resume();
    if (!playing)
      store.save({ ...newRecord("music", names[track]), id: "music/last" });
    setPlaying(!playing);
  }
  return (
    <PhoneScreen
      className={s.screen}
      header={<h2 data-phone-part="title">music</h2>}
      bottom={
        <PhonePart part="bar">
          <div className={s.player}>
            <Button
              aria-label="previous"
              onClick={() => changeTrack((track + 2) % 3)}
            >
              <Glyph name="skip-back" />
            </Button>
            <Button aria-label={playing ? "pause" : "play"} onClick={toggle}>
              <Glyph name={playing ? "pause" : "play"} />
            </Button>
            <Button
              aria-label="next"
              onClick={() => changeTrack((track + 1) % 3)}
            >
              <Glyph name="skip-forward" />
            </Button>
          </div>
        </PhonePart>
      }
    >
      <PhonePart>
        <PhoneChange className={s.shot} value={track} effect="fade">
          {track === 1 ? (
            <Scene variant={0} />
          ) : (
            <svg viewBox="0 0 300 300" aria-hidden="true">
              <rect
                width="300"
                height="300"
                fill={track ? "#151849" : "#f04c36"}
              />
              <circle
                cx={track ? 110 : 180}
                cy={track ? 109 : 156}
                r="92"
                fill={track ? "#bbbafb" : "#ffca63"}
              />
              {Array.from({ length: 16 }, (_, i) => (
                <path
                  key={i}
                  fill={track ? "#362786" : "#95234a"}
                  d={`M0 ${158 + i * 10}q75 ${i * 2 - 26} 150 -4t150 0v${i * 0.55 + 2}q-75 ${26 - i * 2} -150 0T0 ${160 + i * 10 + i * 0.55}Z`}
                />
              ))}
            </svg>
          )}
        </PhoneChange>
      </PhonePart>
      <PhonePart>
        <PhoneChange value={track}>
          <h3>{names[track]}</h3>
        </PhoneChange>
        <small>Pane · original loops</small>
      </PhonePart>
    </PhoneScreen>
  );
}
function Dialer({ store, number = "" }: { store: Store; number?: string }) {
  const [value, set] = useState(number);
  const [open, keypad] = useState(!!number);
  const [tab, change] = useState("history");
  const [picker, pick] = useState(false);
  usePhoneModal(open, () => keypad(false));
  usePhoneModal(picker, () => pick(false));
  function dial(n: string) {
    set(n);
    keypad(true);
  }
  const pinned = store.rows.filter((r) => r.id.startsWith("speed/"));
  const calls = store.rows.filter((r) => r.id.startsWith("call/"));
  return (
    <>
      <div inert={picker || open} style={{ position: "absolute", inset: 0 }}>
        <PhoneScreen
          className={s.screen}
          bottom={
            <PhoneCommandBar
              commands={[
                {
                  label: "Keypad",
                  icon: <Glyph name="dots-nine" />,
                  onPress: () => dial(""),
                },
                {
                  label: "Add contact",
                  icon: <Glyph name="plus" />,
                  onPress: () => pick(true),
                },
              ]}
            />
          }
        >
          <PhonePivot
            className={s.history}
            title="phone"
            value={tab}
            onValueChange={change}
            items={[
              {
                id: "history",
                label: "history",
                children: calls.length ? (
                  calls.map((r) => (
                    <button
                      key={r.id}
                      className={s.row}
                      onClick={() => dial(r.title)}
                    >
                      <span>{r.title}</span>
                      <small>{clockTime(r.when)}</small>
                    </button>
                  ))
                ) : (
                  <p className={s.empty}>
                    Calls you make here will appear in your local history.
                  </p>
                ),
              },
              {
                id: "speed",
                label: "speed dial",
                children: pinned.length ? (
                  pinned.map((r) => (
                    <button
                      key={r.id}
                      className={s.row}
                      onClick={() => dial(r.text)}
                    >
                      {r.title}
                      <small>{r.text}</small>
                    </button>
                  ))
                ) : (
                  <p className={s.empty}>
                    Tap the plus sign to add someone to speed dial.
                  </p>
                ),
              },
            ]}
          />
        </PhoneScreen>
      </div>
      <PhonePage
        show={picker}
        direction={picker ? "forward" : "backward"}
        preset="picker"
        className={s.phoneOverlay}
      >
        <Page title="contacts" subtitle="add to speed dial">
          {contacts.map((person) => (
            <button
              key={person.name}
              className={s.row}
              onClick={() => {
                store.save({
                  ...newRecord("speed", person.name, person.number),
                  id: "speed/" + person.number,
                });
                pick(false);
                change("speed");
              }}
            >
              {person.name}
              <small>{person.number}</small>
            </button>
          ))}
        </Page>
      </PhonePage>
      <PhonePage
        show={open}
        direction={open ? "forward" : "backward"}
        appear={!number}
        preset="panel"
        className={s.phoneOverlay}
      >
        <PhoneScreen
          className={s.screen}
          header={
            <>
              <PhonePart part="title">Phone off</PhonePart>
              <div className={s.number}>
                <TextBox
                  aria-label="Number"
                  type="tel"
                  placeholder="enter a number"
                  maxLength={32}
                  value={value}
                  onChange={(e) => set(e.target.value)}
                />
                <button
                  disabled={!value}
                  aria-label="Delete digit"
                  onClick={() => set(value.slice(0, -1))}
                >
                  <Glyph name="backspace" />
                </button>
              </div>
            </>
          }
          bottom={
            <PhonePart part="content" className={s.keypad}>
              <div className={s.dial}>
                {[..."123456789*0#"].map((n, i) => (
                  <button
                    key={n}
                    aria-label={n}
                    onClick={() => set((value + n).slice(0, 32))}
                  >
                    {n}
                    <small>
                      {
                        [
                          "",
                          "abc",
                          "def",
                          "ghi",
                          "jkl",
                          "mno",
                          "pqrs",
                          "tuv",
                          "wxyz",
                          "",
                          "+",
                          "",
                        ][i]
                      }
                    </small>
                  </button>
                ))}
              </div>
              <div className={s.callRow}>
                <button
                  aria-label="Add to history"
                  className={s.call}
                  disabled={!value.trim()}
                  onClick={() => {
                    store.save(newRecord("call", value.trim()));
                    set("");
                    change("history");
                    keypad(false);
                  }}
                >
                  call
                </button>
                <button
                  className={s.call}
                  aria-label="Close keypad"
                  onClick={() => keypad(false)}
                >
                  close
                </button>
              </div>
            </PhonePart>
          }
        >
          <small>Simulated calls only</small>
        </PhoneScreen>
      </PhonePage>
    </>
  );
}
function Chat({
  person,
  store,
}: {
  person: (typeof contacts)[number];
  store: Store;
}) {
  const [text, set] = useState("");
  const messages = store.rows
    .filter((r) => r.id.startsWith("chat/") && r.title === person.name)
    .reverse();
  return (
    <PhoneScreen
      className={s.screen}
      followEnd
      header={
        <PhonePart part="title" className={s.recipient}>
          {person.name}
        </PhonePart>
      }
      bottom={
        <PhonePart part="bar" className={s.chat}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!text.trim()) return;
              store.save(newRecord("chat", person.name, text.trim()));
              set("");
              e.currentTarget
                .querySelector("input")
                ?.focus({ preventScroll: true });
            }}
          >
            <TextBox
              aria-label="Message"
              placeholder="type a message"
              value={text}
              onChange={(e) => set(e.target.value)}
            />
            <Button type="submit" aria-label="send" disabled={!text.trim()}>
              <Glyph name="paper-plane-right" />
            </Button>
          </form>
        </PhonePart>
      }
    >
      <PhonePart part="content" className={s.chat}>
        <p className={s.bubble}>{person.preview}</p>
        {messages.map((r) => (
          <p key={r.id} className={s.bubble}>
            <span>{r.text}</span>
            <time>{clockTime(r.when)}</time>
          </p>
        ))}
      </PhonePart>
    </PhoneScreen>
  );
}
export function Apps({
  pinned,
  locked,
  pin,
  route,
  nav,
  store,
}: {
  pinned: string[];
  locked: boolean;
  pin: (id: string) => void;
  route: string;
  nav: PhoneNavigation;
  store: Store;
}) {
  const other = utilityPage(route, store.rows, pinned, locked);
  if (other) {
    const run = (action: string) =>
      perform(
        action,
        (id) => nav.navigate(id, { selectedId: action }),
        pin,
        store.save,
      );
    return (
      <PhoneScreen
        className={s.screen}
        header={
          <>
            <PhonePart part="title" className={s.context}>
              {other.context}
            </PhonePart>
            <h2 data-phone-part="heading">{other.heading}</h2>
          </>
        }
        bottom={
          route !== "games" &&
          other.commands.length > 0 && (
            <PhoneCommandBar
              commands={other.commands.map(({ label, action }) => ({
                label,
                icon: (
                  <Glyph name={label.includes("Redeem") ? "check" : "plus"} />
                ),
                onPress: () => run(action),
              }))}
            />
          )
        }
      >
        {other.description && (
          <p data-phone-part="row" className={s.empty}>
            {other.description}
          </p>
        )}
        {other.sender && (
          <h3 data-phone-part="row" className={s.sender}>
            {other.sender}
          </h3>
        )}
        {["guide", "letter", "place"].includes(other.kind) && (
          <PhonePart>
            <p className={s.article}>{other.info[0]}</p>
          </PhonePart>
        )}
        {["maps", "place"].includes(other.kind) && (
          <PhonePart part="content">
            <svg
              className={s.map}
              viewBox="0 0 320 174"
              aria-label="Sample walking route"
              role="img"
            >
              <path d="M0 31L51 80L71 174H0Z" fill="#137595" />
              <path d="M216 0H320V81H216Z" fill="#307347" />
              <path d={streets} fill="none" stroke="#999" strokeWidth="4" />
              <path d={walk} fill="none" stroke="#fff" strokeWidth="9" />
              <path d={walk} fill="none" stroke="#0055c0" strokeWidth="5" />
              {routePoints.map(([x, y], i) => (
                <g key={i}>
                  <circle
                    cx={x}
                    cy={y}
                    r={15}
                    fill={i === other.index ? "#0064cd" : "#111"}
                    stroke="#fff"
                    strokeWidth="2"
                  />
                  <text x={x} y={y + 6} textAnchor="middle" fill="white">
                    {i + 1}
                  </text>
                </g>
              ))}
            </svg>
          </PhonePart>
        )}
        {route === "usage" && (
          <PhonePart>
            <h3 className={s.metric}>{other.info[2].split(" ")[0]} KB</h3>
            <small>estimated on this device</small>
            {other.info.slice(0, 2).map((line) => (
              <p key={line}>{line}</p>
            ))}
          </PhonePart>
        )}
        {route === "wallet" && (
          <PhonePart>
            <div className={s.card}>
              <PhoneChange value={other.info[1]}>
                <h3>{other.info[1]}</h3>
              </PhoneChange>
              <div>
                {Array.from({ length: 10 }, (_, i) => (
                  <span key={i} data-stamped={i < stamps(store.rows)} />
                ))}
              </div>
            </div>
          </PhonePart>
        )}
        {route === "games" && (
          <PhonePart>
            <output className={s.summary}>{other.info[1]}</output>
            <div className={s.scores}>
              {other.actions.map(({ label, action }, i) => (
                <button
                  key={label}
                  aria-label={label}
                  onClick={() => run(action)}
                >
                  <PhoneChange value={other.info[1].split(" — ")[i]}>
                    {other.info[1].split(" — ")[i]}
                  </PhoneChange>
                  <span>{i ? "red" : "blue"} +1</span>
                </button>
              ))}
            </div>
          </PhonePart>
        )}
        {other.list.map(
          ({ action, label, title, caption, preview, icon }, i) => (
            <PhonePart key={action} itemId={action}>
              <button
                className={s.row}
                aria-label={label}
                onClick={() => run(action)}
              >
                {icon && (
                  <i>
                    <Glyph name={icon} />
                  </i>
                )}
                {route === "maps" && <i>{i + 1}</i>}
                {caption && <small data-phone-label="">{caption}</small>}
                <span>{title}</span>
                {preview && <small className={s.preview}>{preview}</small>}
              </button>
            </PhonePart>
          ),
        )}
      </PhoneScreen>
    );
  }
  const [section, param] = route.split(":");
  const person = contacts[Number(param)] ?? contacts[0];
  switch (section) {
    case "camera":
      return <Camera store={store} nav={nav} />;
    case "photos":
      return <Photos store={store} />;
    case "music":
      return <Music active={nav.active} store={store} />;
    case "phone":
      return <Dialer store={store} number={param} />;
    case "calculator":
      return <Calculator />;
    case "weather":
      return (
        <Weather rows={store.rows} save={store.save} active={nav.active} />
      );
    case "shopping":
      return <Shopping store={store} nav={nav} />;
    case "calendar":
      return (
        <Calendar
          rows={store.rows}
          day={store.day}
          select={store.selectDay}
          nav={nav}
        />
      );
    case "alarms":
    case "notes":
      return <Organizer kind={section} store={store} nav={nav} />;
    case "edit":
      return <Editor id={param} nav={nav} store={store} />;
    case "recipients":
      return (
        <Page title="new message" subtitle="messaging">
          {contacts.map((c, i) => (
            <button
              key={c.name}
              className={s.contact}
              data-phone-part="row"
              data-phone-id={c.name}
              onClick={() =>
                nav.navigate("chat:" + i, {
                  selectedId: c.name,
                  transition: threadTransition,
                })
              }
            >
              <Portrait index={i} />
              <span data-phone-label="">{c.name}</span>
            </button>
          ))}
        </Page>
      );
    case "people":
      return (
        <PhonePanorama
          splitRows
          title="people"
          items={[
            {
              id: "all",
              label: "all",
              children: directory.map(({ person: c, index: i }) => (
                <div key={c.name}>
                  <div data-phone-part="row" className={s.initial}>
                    {c.name[0].toLowerCase()}
                  </div>
                  <button
                    type="button"
                    className={s.contact}
                    onClick={() =>
                      nav.navigate("contact:" + i, {
                        selectedId: c.name,
                        transition: profileTransition,
                      })
                    }
                    data-phone-id={c.name}
                    data-phone-part="row"
                  >
                    <Portrait index={i} />
                    <span data-phone-label="">{c.name}</span>
                  </button>
                </div>
              )),
            },
            {
              id: "together",
              label: "together",
              children: (
                <div data-phone-part="content" className={s.together}>
                  {contacts.map((c, i) => (
                    <button
                      type="button"
                      key={c.name}
                      aria-label={c.name}
                      onClick={() =>
                        nav.navigate("contact:" + i, {
                          transition: profileTransition,
                        })
                      }
                    >
                      <Portrait index={i} />
                    </button>
                  ))}
                </div>
              ),
            },
            {
              id: "news",
              label: "what’s new",
              children: (
                <>
                  <p data-phone-part="row">Maya shared a photo.</p>
                  <div data-phone-part="content" className={s.shot}>
                    <Scene variant={0} />
                  </div>
                </>
              ),
            },
          ]}
        />
      );
    case "contact":
      return (
        <PhonePivot
          title={person.name}
          items={[
            {
              id: "profile",
              label: "profile",
              children: (
                <>
                  <PhonePart>
                    <div className={s.profile}>
                      <Portrait index={contacts.indexOf(person)} />
                    </div>
                  </PhonePart>
                  <button
                    aria-label="phone"
                    className={s.row}
                    onClick={() => nav.navigate("phone:" + person.number)}
                  >
                    call mobile<small>{person.number}</small>
                  </button>
                  <button
                    aria-label="message"
                    className={s.row}
                    onClick={() => nav.navigate("chat:" + param)}
                  >
                    text+chat<small>SMS</small>
                  </button>
                </>
              ),
            },
            {
              id: "history",
              label: "history",
              children: (
                <button
                  className={s.row}
                  onClick={() => nav.navigate("chat:" + param)}
                >
                  messages
                  <small>
                    {store.rows.find(
                      (r) =>
                        r.id.startsWith("chat/") && r.title === person.name,
                    )?.text ?? person.preview}
                  </small>
                </button>
              ),
            },
          ]}
        />
      );
    case "messaging":
      return <ThreadList nav={nav} store={store} />;
    case "chat":
      return <Chat person={person} store={store} />;
    default:
      return null;
  }
}
function ThreadList({ nav, store }: { nav: PhoneNavigation; store: Store }) {
  const [filter, search] = useState<string | null>(null);
  usePhoneModal(filter !== null, () => search(null));
  const list = conversations(store.rows).filter(
    ({ person, last }) =>
      !filter ||
      (person.name + " " + (last?.text ?? person.preview))
        .toLowerCase()
        .includes(filter.toLowerCase()),
  );
  return (
    <PhoneScreen
      className={s.screen}
      header={
        <>
          <PhonePart part="title" className={s.context}>
            messaging
          </PhonePart>
          <h2 data-phone-part="heading">threads</h2>
          {filter !== null && (
            <PhonePart>
              <TextBox
                aria-label="Search threads"
                placeholder="search threads"
                value={filter}
                onChange={(e) => search(e.target.value)}
              />
            </PhonePart>
          )}
        </>
      }
      bottom={
        <PhoneCommandBar
          commands={[
            {
              label: "new message",
              icon: <Glyph name="plus" />,
              onPress: () => nav.navigate("recipients"),
            },
            {
              label: filter === null ? "Search threads" : "Close search",
              icon: <Glyph name={filter === null ? "magnifying-glass" : "x"} />,
              onPress: () => search(filter === null ? "" : null),
            },
          ]}
        />
      }
    >
      {!list.length && <p data-phone-part="row">No matching threads</p>}
      {list.map(({ person: c, index: i, last }) => (
        <PhonePart itemId={c.name} key={c.name}>
          <button
            className={s.row}
            onClick={() =>
              nav.navigate("chat:" + i, {
                selectedId: c.name,
                transition: threadTransition,
              })
            }
          >
            {last && <time className={s.stamp}>{clockTime(last.when)}</time>}
            <span data-phone-label="" style={{ display: "inline-block" }}>
              {c.name}
            </span>
            <small className={s.preview}>{last?.text ?? c.preview}</small>
          </button>
        </PhonePart>
      ))}
    </PhoneScreen>
  );
}
