"use client";
import {
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type ReactNode,
  type CSSProperties,
} from "react";
import { useContext, useEffect } from "react";
import {
  NavigationContext,
  usePageStack,
  StackContent,
  type PageStackProps,
  type StackHandle,
} from "./phoneNavigation.js";
import { RecoverPageFocus } from "./PhoneChange.js";
import { PhonePage } from "./PhonePage.js";
import { Theme } from "./Theme.js";
import {
  phoneAccents,
  phoneAccentText,
  accentInk,
  type PhoneAccent,
} from "./phoneKit.js";
import { Pressable } from "./Pressable.js";

function focusHeading(host: HTMLElement) {
  const heading = host.querySelector<HTMLElement>(
    "h1,h2,h3,h4,h5,h6,[role=heading]",
  );
  if (heading && !heading.hasAttribute("tabindex")) heading.tabIndex = -1;
  (heading ?? host).focus({ preventScroll: true });
}

export function PageStack(props: PageStackProps) {
  const stack = usePageStack(props);
  const parent = useContext(NavigationContext);
  useEffect(() => {
    if (parent?.active) return parent.onBack(stack.back);
  }, [parent, stack.back]);
  const root = useRef<HTMLDivElement>(null);
  const triggers = useRef(new Map<number, HTMLElement>());
  const previous = useRef(stack.top.key);
  useImperativeHandle(props.handle, () => ({
    home: stack.home,
    back: stack.back,
    exit: stack.exit,
  }));
  useLayoutEffect(() => {
    // Back can interrupt the incoming heading before its entry ever receives focus.
    if (!stack.available) {
      // Keep Escape inside this stack while both pages are inert. Never
      // move focus away from an unrelated control or an enclosing dialog.
      const host = root.current;
      if (host && triggers.current.size && !host.closest("[inert]")) {
        const focused = host.ownerDocument.activeElement;
        if (
          focused === host.ownerDocument.body ||
          (focused && host.contains(focused) && focused.closest("[inert]"))
        )
          host.focus({ preventScroll: true });
      }
      previous.current = -1;
      return;
    }
    if (previous.current === stack.top.key) return;
    const key = stack.top.key;
    const trigger = triggers.current.get(key);
    const host = root.current?.querySelector<HTMLElement>(
      "[data-phone-current]",
    );
    if (trigger?.isConnected && !trigger.closest("[inert]"))
      trigger.focus({ preventScroll: true });
    else if (host) focusHeading(host);
    previous.current = key;
    for (const id of triggers.current.keys())
      if (!stack.pages.some((p) => p.entry.key === id))
        triggers.current.delete(id);
  });
  return (
    <div
      ref={root}
      className="wp-phone-stack"
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.defaultPrevented || e.repeat) return;
        if (
          e.key !== "Escape" &&
          (e.key !== "Backspace" ||
            (e.target as HTMLElement).closest(
              "input,textarea,[contenteditable]",
            ))
        )
          return;
        if (stack.back()) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
    >
      {stack.pages.map(({ entry, page, navigation, current, exiting }) => (
        <div
          key={entry.key}
          data-phone-viewport=""
          tabIndex={-1}
          data-phone-current={current ? "" : undefined}
          hidden={!current}
          inert={!current || !page.show}
          aria-hidden={!current || !page.show}
          onClickCapture={(e) => {
            const control = (e.target as Element).closest<HTMLElement>(
              "button,a[href],[tabindex]",
            );
            if (control && navigation.active)
              triggers.current.set(entry.key, control);
          }}
          onFocusCapture={(e) => {
            if (navigation.active) triggers.current.set(entry.key, e.target);
          }}
        >
          <NavigationContext.Provider value={navigation}>
            <RecoverPageFocus.Provider
              value={() => {
                const last = triggers.current.get(entry.key);
                const host = root.current?.querySelector<HTMLElement>(
                  "[data-phone-current]",
                );
                if (
                  navigation.active &&
                  last &&
                  !last.isConnected &&
                  host &&
                  (host.ownerDocument.activeElement ===
                    host.ownerDocument.body ||
                    host.ownerDocument.activeElement === host)
                )
                  focusHeading(host);
              }}
            >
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
                <PhonePage {...page}>
                  <StackContent
                    render={props.render}
                    navigation={navigation}
                    exiting={exiting}
                  />
                </PhonePage>
              )}
            </RecoverPageFocus.Provider>
          </NavigationContext.Provider>
        </div>
      ))}
    </div>
  );
}

export interface NavigationBarProps {
  onBack: () => void;
  onStart?: () => void;
  onSearch?: () => void;
}
export function NavigationBar({
  onBack,
  onStart,
  onSearch,
}: NavigationBarProps) {
  return (
    <nav className="wp-phone-nav" aria-label="Phone navigation">
      <Pressable aria-label="Back" onClick={onBack}>
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M11 4l-8 8 8 8M3 12h19" />
        </svg>
      </Pressable>
      {onStart && (
        <Pressable aria-label="Start" onClick={onStart}>
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M1 4l9-1.3v8.6H1zm10.2-1.5L23 1v10.3H11.2zM1 12.5h9v8.7L1 20zm10.2 0H23V23l-11.8-1.6z" />
          </svg>
        </Pressable>
      )}
      {onSearch && (
        <Pressable aria-label="Search" onClick={onSearch}>
          <svg
            width="23"
            height="23"
            viewBox="0 0 24 24"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="10" cy="10" r="7" />
            <path d="m15 15 7 7" />
          </svg>
        </Pressable>
      )}
    </nav>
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
  const color = phoneAccents[accent];
  return (
    <Theme
      mode={mode}
      className="wp-phone-frame"
      style={
        {
          "--wp-accent": color,
          "--wp-accent-text": phoneAccentText(accent, mode),
          "--wp-on-accent": accentInk(color),
        } as CSSProperties
      }
    >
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
