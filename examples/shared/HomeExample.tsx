"use client";

import { useId, useRef, useState } from "react";
import {
  PageHeader,
  BoardButton,
  Button,
  Dialog,
  Theme,
  Text,
  TileBoard,
} from "@pane-ui/react";
import s from "./Home.module.css";

const devices = {
  floor: { label: "Floor lamp", watts: 12, icon: "lamp" },
  desk: { label: "Desk lamp", watts: 8, icon: "desk" },
  plug: { label: "Smart plug", watts: 0, icon: "plug" },
  counter: { label: "Counter lights", watts: 16, icon: "strip" },
  fan: { label: "Extractor fan", watts: 45, icon: "fan" },
} as const;

type Device = keyof typeof devices;
type State = {
  floor: boolean;
  desk: boolean;
  counter: boolean;
  fan: boolean;
  target: number;
};

const scenes: { name: string; description: string; settings: State }[] = [
  {
    name: "Home",
    description: "Living room lit, 22 °C",
    settings: {
      floor: true,
      desk: false,
      counter: true,
      fan: false,
      target: 22,
    },
  },
  {
    name: "Work",
    description: "Office lit, 21 °C",
    settings: {
      floor: false,
      desk: true,
      counter: false,
      fan: false,
      target: 21,
    },
  },
  {
    name: "Away",
    description: "Lights off, 18 °C",
    settings: {
      floor: false,
      desk: false,
      counter: false,
      fan: false,
      target: 18,
    },
  },
];

const ambient = 20;

function estimatedWatts(state: State) {
  const climate = Math.abs(state.target - ambient) * 90;
  return (
    climate +
    (state.floor ? devices.floor.watts : 0) +
    (state.desk ? devices.desk.watts : 0) +
    (state.counter ? devices.counter.watts : 0) +
    (state.fan ? devices.fan.watts : 0)
  );
}

const iconPaths = {
  lamp: "M7 11 9 4h6l2 7H7Zm5 0v9m-4 0h8",
  desk: "m15 4 5 4-4 5-5-4 4-5Zm-2 7-5 5v4m-4 0h10",
  plug: "M8 3v6m8-6v6M6 9h12v2a6 6 0 0 1-12 0V9Zm6 8v4",
  strip: "M3 7h18v5H3zm3 8-1 3m7-3v4m6-4 1 3",
  fan: "M12 10C8 7 10 3 13 3s3 4 1 7m0 2c5-2 8 1 7 4s-5 2-8-1m-2-1c0 5-4 7-6 5s0-6 5-7",
};

function DeviceIcon({ icon }: { icon: keyof typeof iconPaths }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={iconPaths[icon]} />
      {icon === "fan" && <circle cx="12" cy="12" r="2" />}
    </svg>
  );
}

function FloorPlan({ state }: { state: State }) {
  return (
    <svg
      className={s.plan}
      viewBox="0 0 310 168"
      aria-hidden="true"
      fill="none"
    >
      <path
        className={s.guide}
        d="M10 22h290M10 146h290M28 8v152M282 8v152M155 8v152"
      />
      <path
        className={s.roomFill}
        data-lit={state.floor}
        d="M29 23h150v122H29z"
      />
      <path
        className={s.roomFill}
        data-lit={state.desk}
        d="M179 23h102v60H179z"
      />
      <path
        className={s.roomFill}
        data-lit={state.counter}
        d="M179 83h102v62H179z"
      />
      <path
        className={s.walls}
        d="M29 23h252v122H29zM179 23v37m0 20v29m0 20v16m0-62h102"
      />
      <path
        className={s.furniture}
        d="M44 64h29v58H44zm7 5v47m5-40h17m-17 32h17M98 80h29v24H98zm52-24v70m-5-61v50M243 29h32v22h-32zm-18 4h12v14h-12zm-10 94h61v12h-61zm46-40h15v40h-15zm-39 44h10m14 0h7"
      />
      <circle
        className={s.fixture}
        data-lit={state.floor}
        cx="106"
        cy="52"
        r="8"
      />
      <circle
        className={s.fixture}
        data-lit={state.desk}
        cx="259"
        cy="41"
        r="5"
      />
      <path className={s.fixture} data-lit={state.counter} d="M239 132h19" />
      <text x="88" y="133">
        LIVING
      </text>
      <text x="204" y="71">
        OFFICE
      </text>
      <text x="203" y="105">
        KITCHEN
      </text>
    </svg>
  );
}

export function HomeExample() {
  const [state, setState] = useState(scenes[0].settings);
  const [scene, setScene] = useState<string | null>(scenes[0].name);
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(state.target);
  const thermostat = useRef<HTMLButtonElement>(null);
  const id = useId();
  const watts = estimatedWatts(state);

  function tile(key: Device) {
    const { label, watts, icon } = devices[key];
    const offline = key === "plug";
    const on = !offline && state[key];
    return {
      id: key,
      content: (
        <BoardButton
          label={label}
          className={s.device}
          bodyClassName={s.deviceBody}
          labelClassName={s.deviceLabel}
          data-active={on}
          disabled={offline}
          aria-pressed={offline ? undefined : on}
          aria-describedby={id + key}
          onClick={() => {
            if (key === "plug") return;
            setState({ ...state, [key]: !on });
            setScene(null);
            setNotice(label + (on ? " turned off." : " turned on."));
          }}
        >
          <DeviceIcon icon={icon} />
          <small id={id + key}>
            {offline ? "Offline" : on ? watts + " W" : "Off"}
          </small>
        </BoardButton>
      ),
    };
  }

  return (
    <Theme className={s.home} mode="dark">
      <header className={s.hero}>
        <div>
          <PageHeader
            level={2}
            context="Simulated home"
            heading="maple house"
          />
          <dl className={s.summary}>
            <div>
              <dt>Indoors</dt>
              <dd>
                <Text variant="metric">{ambient} °C</Text>
              </dd>
            </div>
            <div>
              <dt>Estimated load</dt>
              <dd>
                <Text variant="metric">{watts} W</Text>
              </dd>
            </div>
          </dl>
        </div>
        <FloorPlan state={state} />
      </header>
      <section className={s.scenes} aria-labelledby={id + "scenes"}>
        <h3 id={id + "scenes"}>
          <Text variant="title">Scenes</Text>
        </h3>
        <div className={s.sceneButtons}>
          {scenes.map(({ name, settings, description }) => (
            <Button
              key={name}
              className={s.scene}
              aria-label={name + " scene"}
              aria-describedby={id + name}
              aria-pressed={scene === name}
              onClick={() => {
                setState(settings);
                setScene(name);
                setNotice(
                  name +
                    " scene applied. Estimated load " +
                    estimatedWatts(settings) +
                    " watts.",
                );
              }}
            >
              <span>{name}</span>
              <small id={id + name}>{description}</small>
            </Button>
          ))}
        </div>
      </section>
      <TileBoard
        className={s.board}
        role="group"
        aria-describedby={id + "hint"}
        aria-label="Room controls"
        captions="always"
        stackAt="narrow"
        navigation="spatial"
        groups={[
          {
            label: "Living room",
            rows: ["climate climate floor"],
            rowsAt: {
              medium: ["climate climate", "floor floor"],
              narrow: ["climate climate floor floor"],
            },
            items: [
              {
                id: "climate",
                content: (
                  <BoardButton
                    ref={thermostat}
                    label="Thermostat"
                    className={s.thermostat}
                    bodyClassName={s.temperature}
                    labelClassName={s.deviceLabel}
                    aria-haspopup="dialog"
                    aria-describedby={id + "target"}
                    artwork={
                      <svg
                        className={s.thermal}
                        width="100%"
                        height="100%"
                        fill="none"
                      >
                        <circle cx="86%" cy="15%" r="21%" />
                        <circle cx="86%" cy="15%" r="30%" />
                        <circle cx="86%" cy="15%" r="39%" />
                      </svg>
                    }
                    onClick={() => {
                      setDraft(state.target);
                      setEditing(true);
                    }}
                  >
                    <span id={id + "target"}>
                      Set to <strong>{state.target} °C</strong>
                    </span>
                  </BoardButton>
                ),
              },
              tile("floor"),
            ],
          },
          {
            label: "Office",
            rows: ["desk plug"],
            rowsAt: {
              medium: ["desk desk", "plug plug"],
              narrow: ["desk desk plug plug"],
            },
            items: [tile("desk"), tile("plug")],
          },
          {
            label: "Kitchen",
            rows: ["counter fan"],
            rowsAt: {
              medium: ["counter counter", "fan fan"],
              narrow: ["counter counter fan fan"],
            },
            items: [tile("counter"), tile("fan")],
          },
        ]}
      />
      <p className={s.note} id={id + "hint"}>
        Use arrow keys to move between devices. Estimated combined load for
        these devices and climate control. Changes reset on reload.
      </p>
      <p className={s.visuallyHidden} role="status">
        {notice}
      </p>
      <Dialog
        open={editing}
        onOpenChange={setEditing}
        finalFocusRef={thermostat}
        title="Thermostat"
        description="Set a temperature between 16 and 28 °C."
      >
        <div className={s.setpoint}>
          <Button
            aria-label="Lower temperature"
            disabled={draft === 16}
            onClick={() => setDraft(draft - 1)}
          >
            −
          </Button>
          <output aria-label="Target temperature">{draft} °C</output>
          <Button
            aria-label="Raise temperature"
            disabled={draft === 28}
            onClick={() => setDraft(draft + 1)}
          >
            +
          </Button>
        </div>
        <div className={s.dialogActions}>
          <Button onClick={() => setEditing(false)}>Cancel</Button>
          <Button
            variant="accent"
            onClick={() => {
              if (draft !== state.target) {
                setState({ ...state, target: draft });
                setScene(null);
              }
              setNotice("Thermostat set to " + draft + " degrees Celsius.");
              setEditing(false);
            }}
          >
            Save temperature
          </Button>
        </div>
      </Dialog>
    </Theme>
  );
}
