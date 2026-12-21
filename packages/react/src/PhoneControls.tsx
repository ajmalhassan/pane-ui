"use client";
import { usePhoneModal } from "./phoneNavigation.js";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "./Button.js";
import { Pressable } from "./Pressable.js";
import { Dialog, AlertDialog } from "./Dialog.js";
import { PhonePage } from "./PhonePage.js";
import {
  accentNames,
  accentInk,
  phoneAccents,
  formatShortDate,
  formatTimeOfDay,
  dateFields,
  changeDatePart,
  loopIndex,
  type AccentPickerProps,
  type PhoneDateProps,
  type PickerProps,
} from "./phoneKit.js";

export function AccentPicker({
  label = "Accent color",
  value,
  onValueChange,
}: AccentPickerProps) {
  return (
    <fieldset className="wp-phone-palette">
      <legend>{label}</legend>
      {accentNames.map((name) => (
        <Pressable
          key={name}
          aria-label={name}
          aria-pressed={name === value}
          title={name}
          onClick={() => onValueChange(name)}
          style={{
            background: phoneAccents[name],
            color: accentInk(phoneAccents[name]),
          }}
        >
          {name === value ? "✓" : null}
        </Pressable>
      ))}
    </fieldset>
  );
}
export function LoopingSelector({
  label,
  options,
  value,
  onValueChange,
}: PickerProps) {
  const index = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const drag = useRef<{ id: number; y: number; index: number } | null>(null);
  const [offset, move] = useState(0);
  const select = (i: number) => {
    const option = options[loopIndex(i, options.length)];
    if (option && option.value !== value) onValueChange(option.value);
  };
  const current = options[index];
  return (
    <div className="wp-phone-wheel">
      <span>{label}</span>
      <button
        type="button"
        aria-label={"Previous " + label}
        disabled={options.length < 2}
        onClick={() => select(index - 1)}
      >
        {options[loopIndex(index - 1, options.length)]?.label}
      </button>
      <div
        tabIndex={0}
        role="spinbutton"
        aria-label={label}
        aria-valuemin={1}
        aria-valuemax={Math.max(options.length, 1)}
        aria-valuenow={index + 1}
        aria-valuetext={current?.label}
        aria-disabled={!current}
        onKeyDown={(event) => {
          const keys: Record<string, number> = {
            ArrowUp: index - 1,
            ArrowDown: index + 1,
            Home: 0,
            End: options.length - 1,
            PageUp: index - 5,
            PageDown: index + 5,
          };
          if (Object.prototype.hasOwnProperty.call(keys, event.key)) {
            event.preventDefault();
            select(keys[event.key]);
          }
        }}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          drag.current = { id: e.pointerId, y: e.clientY, index };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (d?.id === e.pointerId) move(e.clientY - d.y);
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          if (d?.id === e.pointerId) {
            drag.current = null;
            move(0);
            select(d.index - Math.round((e.clientY - d.y) / 44));
          }
        }}
        onLostPointerCapture={() => {
          drag.current = null;
          move(0);
        }}
        onPointerCancel={() => {
          drag.current = null;
          move(0);
        }}
      >
        <span style={{ transform: "translateY(" + (offset % 44) + "px)" }}>
          {
            options[loopIndex(index - Math.trunc(offset / 44), options.length)]
              ?.label
          }
        </span>
      </div>
      <button
        type="button"
        aria-label={"Next " + label}
        disabled={options.length < 2}
        onClick={() => select(index + 1)}
      >
        {options[loopIndex(index + 1, options.length)]?.label}
      </button>
    </div>
  );
}
// The native dialog top layer escapes transforms and clipping. Anchor it to
// the owning phone, even if the host scrolls or changes layout while open.
function usePhoneDialog(open: boolean, dismiss: () => void) {
  usePhoneModal(open, dismiss);
  const [node, attach] = useState<HTMLDialogElement | null>(null);
  useLayoutEffect(() => {
    const frame = node?.closest<HTMLElement>(".wp-phone-frame");
    if (!node || !frame) return;
    const sync = () => {
      const rect = frame.getBoundingClientRect();
      const top = Math.max(0, rect.top),
        bottom = Math.min(window.innerHeight, rect.bottom);
      const height = bottom - top;
      if (height < 160) return;
      node.dataset.framed = "";
      Object.assign(node.style, {
        left: rect.left + "px",
        top: top + "px",
        width: rect.width + "px",
        height: height + "px",
      });
    };
    sync();
    const resize =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(sync) : null;
    resize?.observe(frame);
    window.addEventListener("resize", sync);
    window.addEventListener("scroll", sync, true);
    return () => {
      resize?.disconnect();
      window.removeEventListener("resize", sync);
      window.removeEventListener("scroll", sync, true);
    };
  }, [node]);
  return attach;
}
export function FullScreenPopup({
  open,
  title,
  onDismiss,
  children,
}: {
  open: boolean;
  title: string;
  onDismiss: () => void;
  children: ReactNode;
}) {
  // Keep the dialog and its Back handler until the swivel has actually finished.
  const [retained, retain] = useState(open);
  if (open && !retained) retain(true);
  return (
    <Dialog
      ref={usePhoneDialog(open || retained, onDismiss)}
      open={open || retained}
      onOpenChange={onDismiss}
      title={title}
      duration={0}
      className="wp-phone-popup"
      onKeyDown={(e) => {
        if (e.key === "Escape") e.stopPropagation();
      }}
    >
      <PhonePage
        show={open}
        appear
        preset="swivel"
        onExited={() => retain(false)}
      >
        {children}
      </PhonePage>
    </Dialog>
  );
}
export function MessageBox({
  open,
  title,
  message,
  onDismiss,
  actions,
}: {
  open: boolean;
  title: string;
  message: string;
  onDismiss: () => void;
  actions?: ReactNode;
}) {
  return (
    <AlertDialog
      ref={usePhoneDialog(open, onDismiss)}
      open={open}
      title={title}
      description={message}
      onOpenChange={onDismiss}
      onKeyDown={(e) => {
        if (e.key === "Escape") e.stopPropagation();
      }}
    >
      {actions ?? <Button onClick={onDismiss}>close</Button>}
    </AlertDialog>
  );
}

function DateTimePicker({
  time = false,
  label,
  value,
  onValueChange,
  minYear,
  maxYear,
}: PhoneDateProps & { time?: boolean }) {
  const [draft, set] = useState(value);
  const [open, toggle] = useState(false);
  return (
    <>
      <Button
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          set(value);
          toggle(true);
        }}
      >
        {label} ·{" "}
        {time
          ? formatTimeOfDay(value.getHours(), value.getMinutes())
          : formatShortDate(value)}
      </Button>
      <FullScreenPopup
        title={label}
        open={open}
        onDismiss={() => toggle(false)}
      >
        <div className="wp-phone-columns">
          {dateFields(draft, time, minYear, maxYear).map((field, i) => (
            <LoopingSelector
              key={field.label}
              {...field}
              onValueChange={(v) => set(changeDatePart(draft, time, i, v))}
            />
          ))}
        </div>
        <div className="wp-phone-columns">
          <Button
            variant="accent"
            onClick={() => {
              toggle(false);
              onValueChange(draft);
            }}
          >
            done
          </Button>
          <Button onClick={() => toggle(false)}>cancel</Button>
        </div>
      </FullScreenPopup>
    </>
  );
}
export function DatePicker(props: PhoneDateProps) {
  return <DateTimePicker {...props} />;
}
export function TimePicker(props: PhoneDateProps) {
  return <DateTimePicker {...props} time />;
}

export function ListPicker({
  label,
  options,
  value,
  onValueChange,
}: PickerProps) {
  const [open, setOpen] = useState(false);
  const choose = (v: string) => {
    setOpen(false);
    onValueChange(v);
  };
  const full = options.length > 5;
  usePhoneModal(!full && open, () => setOpen(false));
  const items = (
    <div className="wp-phone-options">
      {options.map((o) => (
        <Pressable
          key={o.value}
          aria-pressed={value === o.value}
          onClick={() => choose(o.value)}
        >
          {o.label}
        </Pressable>
      ))}
    </div>
  );
  return (
    <div
      onKeyDown={(e) => {
        if (!full && open && e.key === "Escape") {
          e.stopPropagation();
          setOpen(false);
        }
      }}
    >
      <Button
        disabled={!options.length}
        aria-expanded={open}
        aria-haspopup={full ? "dialog" : undefined}
        onClick={() => setOpen(!open)}
      >
        {label} · {options.find((o) => o.value === value)?.label ?? "choose"}
      </Button>
      {full ? (
        <FullScreenPopup
          open={open}
          title={label}
          onDismiss={() => setOpen(false)}
        >
          {items}
          <Button onClick={() => setOpen(false)}>cancel</Button>
        </FullScreenPopup>
      ) : (
        open && items
      )}
    </div>
  );
}
export function SettingsPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="wp-phone-settings">
      <h2 data-phone-part="title">{title}</h2>
      {children}
    </div>
  );
}

/** Fill a stack page. Only the middle scrolls while the header and command
 * area stay reachable. On very short viewports the whole page can scroll. */
export function PhoneScreen({
  header,
  children,
  bottom,
  className = "",
  scrollRef,
  followEnd = false,
}: {
  header?: ReactNode;
  children?: ReactNode;
  bottom?: ReactNode;
  className?: string;
  scrollRef?: React.Ref<HTMLDivElement>;
  followEnd?: boolean;
}) {
  const content = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const body = content.current,
      pane = body?.parentElement;
    if (!followEnd || !body || !pane) return;
    const reveal = () => {
      pane.scrollTop = pane.scrollHeight;
    };
    reveal();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(reveal);
    observer.observe(body);
    observer.observe(pane);
    return () => observer.disconnect();
  }, [followEnd]);
  return (
    <section className={"wp-phone-screen " + className}>
      {header}
      <div className="wp-phone-scroll" ref={scrollRef}>
        {followEnd ? (
          <div className="wp-phone-end" ref={content}>
            {children}
          </div>
        ) : (
          children
        )}
      </div>
      {bottom}
    </section>
  );
}
export interface PhoneCommand {
  label: string;
  icon: ReactNode;
  onPress: () => void;
  disabled?: boolean;
}

/** Place in PhoneScreen.bottom. Icons are decorative, labels are always accessible. */
export function PhoneCommandBar({
  commands,
}: {
  commands: readonly PhoneCommand[];
}) {
  const [expanded, expand] = useState(false);
  usePhoneModal(expanded, () => expand(false));
  return (
    <div
      className="wp-phone-commands"
      data-phone-part="bar"
      role="group"
      aria-label="Commands"
    >
      {commands.map(({ label, icon, onPress, disabled }) => (
        <Pressable
          key={label}
          type="button"
          aria-label={label}
          disabled={disabled}
          title={label}
          onClick={() => {
            expand(false);
            onPress();
          }}
        >
          <span aria-hidden="true">{icon}</span>
          {expanded && label}
        </Pressable>
      ))}
      <Pressable
        type="button"
        aria-expanded={expanded}
        aria-label="Command labels"
        onClick={() => expand(!expanded)}
      >
        ···
      </Pressable>
    </div>
  );
}
