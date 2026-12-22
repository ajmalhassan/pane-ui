import { useEffect, useImperativeHandle, useRef, type ReactNode } from "react";
import { BackHandler, View } from "react-native";
import { useContext } from "react";
import {
  NavigationContext,
  usePageStack,
  StackContent,
  type PageStackProps,
  type StackHandle,
} from "./phoneNavigation.generated.js";
import { PhonePage } from "./PhonePage.js";
import { TileBoard, type TileBoardProps } from "./Board.js";
import { StartViewport } from "./StartWave.js";
import { AppBar, Pressable } from "./Controls.js";

import { Theme, useTheme } from "./Theme.js";
import type { PhoneAccent } from "./phoneKit.generated.js";

export function PageStack(props: PageStackProps) {
  const stack = usePageStack(props);
  const parent = useContext(NavigationContext);
  useEffect(() => {
    if (parent?.active) return parent.onBack(stack.back);
  }, [parent, stack.back]);
  const viewport = useRef<React.ComponentRef<typeof View>>(null);
  useImperativeHandle(props.handle, () => ({
    home: stack.home,
    back: stack.back,
    exit: stack.exit,
  }));
  useEffect(() => {
    if (parent) return;
    const listener = BackHandler.addEventListener(
      "hardwareBackPress",
      stack.back,
    );
    return () => listener.remove();
  }, [stack.back, parent]);
  return (
    <View
      ref={viewport}
      collapsable={false}
      style={{ flex: 1, overflow: "hidden" }}
    >
      <StartViewport.Provider value={viewport}>
        {stack.pages.map(({ entry, page, navigation, current, exiting }) => (
          <View
            key={entry.key}
            style={{ flex: 1, display: current ? "flex" : "none" }}
            pointerEvents={current ? "auto" : "none"}
            accessibilityElementsHidden={!current}
            importantForAccessibility={current ? "auto" : "no-hide-descendants"}
          >
            <NavigationContext.Provider value={navigation}>
              {entry.key === 0 && props.renderStart ? (
                props.renderStart(navigation, {
                  show: page.show,
                  appear: page.appear,
                  retainSpace: true,
                  selectedId: page.selectedId,
                  onEntered: page.onEntered,
                  onExited: page.onExited,
                })
              ) : (
                <PhonePage {...page} style={{ flex: 1 }}>
                  <StackContent
                    render={props.render}
                    navigation={navigation}
                    exiting={exiting}
                  />
                </PhonePage>
              )}
            </NavigationContext.Provider>
          </View>
        ))}
      </StartViewport.Provider>
    </View>
  );
}
export interface NavigationBarProps {
  onBack: () => void;
  onStart?: () => void;
  onSearch?: () => void;
}
function NavigationIcon({ label }: { label: "Start" | "Back" | "Search" }) {
  const {
    colors: { foreground: ink },
  } = useTheme();
  if (label === "Start")
    return (
      <View
        style={{
          width: 22,
          height: 22,
          flexWrap: "wrap",
          gap: 1,
          justifyContent: "center",
          transform: [{ perspective: 55 }, { rotateY: "-26deg" }],
        }}
      >
        {Array.from({ length: 4 }, (_, i) => (
          <View
            key={i}
            style={{ width: 10, height: 10, backgroundColor: ink }}
          />
        ))}
      </View>
    );
  if (label === "Back")
    return (
      <View style={{ width: 21, height: 2, backgroundColor: ink }}>
        <View
          style={{
            position: "absolute",
            left: 2,
            top: -5,
            width: 12,
            height: 12,
            borderTopWidth: 2,
            borderLeftWidth: 2,
            borderColor: ink,
            transform: [{ rotate: "-45deg" }],
          }}
        />
      </View>
    );
  return (
    <View style={{ width: 22, height: 22 }}>
      <View
        style={{
          width: 16,
          height: 16,
          borderRadius: 8,
          borderWidth: 2,
          borderColor: ink,
        }}
      />
      <View
        style={{
          position: "absolute",
          left: 12,
          top: 16,
          width: 10,
          height: 2,
          backgroundColor: ink,
          transform: [{ rotate: "45deg" }],
        }}
      />
    </View>
  );
}
export function NavigationBar({
  onBack,
  onStart,
  onSearch,
}: NavigationBarProps) {
  return (
    <AppBar>
      {(
        [
          ["Back", onBack],
          ["Start", onStart],
          ["Search", onSearch],
        ] as const
      ).map(
        ([label, action]) =>
          action && (
            <Pressable
              key={label}
              accessibilityLabel={label}
              onPress={action}
              style={{
                flex: 1,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <NavigationIcon label={label} />
            </Pressable>
          ),
      )}
    </AppBar>
  );
}
export interface PhoneFrameProps extends PageStackProps {
  accent?: PhoneAccent;
  mode?: "light" | "dark";
  status?: ReactNode;
  navigationBar?: boolean;
  onStart?: () => void;
  onSearch?: () => void;
}
export function PhoneFrame({
  mode = "dark",
  accent = "cobalt",
  status,
  navigationBar = true,
  handle,
  onStart,
  onSearch,
  ...props
}: PhoneFrameProps) {
  const ref = useRef<StackHandle>(null);
  useImperativeHandle(
    handle,
    () => ({
      home: () => ref.current?.home() ?? false,
      back: () => ref.current?.back() ?? false,
      exit: () => ref.current?.exit() ?? false,
    }),
    [],
  );
  return (
    <Theme mode={mode} phoneAccent={accent} style={{ flex: 1 }}>
      {status}
      <PageStack {...props} handle={ref} />
      {navigationBar && (
        <NavigationBar
          onBack={() => ref.current?.back()}
          onStart={onStart ?? (() => ref.current?.home())}
          onSearch={onSearch}
        />
      )}
    </Theme>
  );
}

export interface PhoneStartProps
  extends Omit<TileBoardProps, "mode" | "launchTile"> {
  selectedId?: string;
}
export function PhoneStart({
  selectedId,
  speed,
  version,
  ...props
}: PhoneStartProps) {
  const nav = useContext(NavigationContext);
  return (
    <TileBoard
      {...props}
      columns={props.columns ?? (props.responsive ? 4 : undefined)}
      mode="start"
      launchTile={selectedId}
      speed={speed ?? nav?.speed}
      version={version ?? nav?.version}
    />
  );
}
