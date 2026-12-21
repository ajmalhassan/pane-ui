import type { AppShortcut } from "@pane-ui/react-native/launcher";
import { requireOptionalNativeModule, type EventEmitter } from "expo";

export type DeviceApp = {
  id: string;
  label: string;
  device: true;
  personal?: boolean;
  image?: string | null;
};
export interface HomeHost {
  deviceFirst?: boolean;
  shortcuts?: (id: string) => Promise<AppShortcut[]>;
  launchShortcut?: (id: string, shortcut: string) => Promise<void>;
  details?: (id: string) => Promise<void>;
  systemSettings?: () => Promise<void>;
  homeSettings?: () => Promise<void>;
  connect(events: {
    catalog: (apps: DeviceApp[]) => void;
    home: () => void;
    removed: (prefix: string) => void;
    role: (held: boolean) => void;
    error: () => void;
  }): () => void;
  launch(id: string): Promise<void>;
  requestHome(): Promise<void>;
}

interface PaneHome
  extends EventEmitter<{
    changed: () => void;
    home: () => void;
    removed: (event: { prefix: string }) => void;
    role: (event: { held: boolean }) => void;
  }> {
  enabled: boolean;
  shortcuts(id: string): Promise<AppShortcut[]>;
  launchShortcut(id: string, shortcut: string): Promise<void>;
  details(id: string): Promise<void>;
  settings(home: boolean): Promise<void>;
  catalog(): Promise<DeviceApp[]>;
  requestHome(): Promise<void>;
  isHome(): Promise<boolean>;
  launch(id: string): Promise<void>;
}

export function getHomeHost(): HomeHost | undefined {
  const native = requireOptionalNativeModule<PaneHome>("PaneHome");
  if (!native?.enabled) return;
  return {
    deviceFirst: true,
    shortcuts: (id) => native.shortcuts(id),
    launchShortcut: (id, shortcut) => native.launchShortcut(id, shortcut),
    details: (id) => native.details(id),
    systemSettings: () => native.settings(false),
    homeSettings: () => native.settings(true),
    launch: (id) => native.launch(id),
    requestHome: () => native.requestHome(),
    connect(events) {
      let active = true;
      let generation = 0;
      const refresh = () => {
        const request = ++generation;
        void native
          .catalog()
          .then((apps) => {
            if (active && request === generation) events.catalog(apps);
          })
          .catch(() => {
            if (active && request === generation) events.error();
          });
      };
      const listeners = [
        native.addListener("removed", ({ prefix }) => events.removed(prefix)),
        native.addListener("home", events.home),
        native.addListener("role", ({ held }) => events.role(held)),
        native.addListener("changed", refresh),
      ];
      refresh();
      void native
        .isHome()
        .then((held) => {
          if (active) events.role(held);
        })
        .catch(() => {
          if (active) events.error();
        });
      return () => {
        active = false;
        listeners.forEach((listener) => listener.remove());
      };
    },
  };
}
