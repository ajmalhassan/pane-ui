import { PhoneScroll } from "./PhoneScroll.js";
import { usePhoneModal } from "./phoneNavigation.generated.js";
import { useState, useRef, type ReactNode } from "react";
import {
  Modal,
  KeyboardAvoidingView,
  ScrollView,
  View,
  TextInput,
  Switch,
  type TextInputProps,
  type SwitchProps,
  PanResponder,
} from "react-native";
import { Pressable, Button } from "./Controls.js";
import { Text, Stack } from "./Typography.js";
import { useTheme } from "./Theme.js";
import { PhonePage, PhonePart } from "./PhonePage.js";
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
} from "./phoneKit.generated.js";

export function ToggleSwitch({
  label,
  ...props
}: SwitchProps & { label: string }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        minHeight: 48,
      }}
    >
      <Text style={{ flex: 1 }}>{label}</Text>
      <Switch
        trackColor={{ true: colors.accent }}
        accessibilityLabel={label}
        {...props}
      />
    </View>
  );
}
export function TextBox({ style, ...props }: TextInputProps) {
  const { colors } = useTheme();
  return (
    <TextInput
      placeholderTextColor={colors.muted}
      {...props}
      style={[
        {
          color: colors.foreground,
          backgroundColor: colors.surface,
          minHeight: 48,
          paddingHorizontal: 10,
          fontSize: 18,
        },
        style,
      ]}
    />
  );
}
export function AccentPicker({
  value,
  onValueChange,
  label = "Accent color",
}: AccentPickerProps) {
  const [size, measure] = useState(0);
  return (
    <View>
      <Text>{label}</Text>
      <View
        onLayout={(e) => measure(e.nativeEvent.layout.width / 4)}
        style={{ flexDirection: "row", flexWrap: "wrap" }}
      >
        {accentNames.map((name) => (
          <Pressable
            key={name}
            accessibilityLabel={name}
            accessibilityState={{ selected: value === name }}
            onPress={() => onValueChange(name)}
            style={{ width: "25%", height: size || 48, padding: 3 }}
          >
            <View
              style={{
                flex: 1,
                backgroundColor: phoneAccents[name],
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text
                variant="title"
                style={{ color: accentInk(phoneAccents[name]) }}
              >
                {value === name ? "✓" : ""}
              </Text>
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
export function LoopingSelector({
  options,
  value,
  label,
  onValueChange,
}: PickerProps) {
  const { colors } = useTheme();
  const index = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const option = (offset: number) =>
    options[loopIndex(index + offset, options.length)];
  const change = (offset: number) => {
    const next = option(offset);
    if (next && next.value !== value) onValueChange(next.value);
  };
  const pan = PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) =>
      Math.abs(g.dy) > 8 && Math.abs(g.dy) > Math.abs(g.dx),
    onPanResponderRelease: (_, g) => change(-Math.round(g.dy / 44)),
  });
  return (
    <View style={{ flex: 1, gap: 6 }} {...pan.panHandlers}>
      <Text>{label}</Text>
      <Pressable
        accessibilityLabel={"Previous " + label}
        disabled={options.length < 2}
        onPress={() => change(-1)}
        style={{
          backgroundColor: colors.surface,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text>{option(-1)?.label}</Text>
      </Pressable>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ text: option(0)?.label }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(e) =>
          change(e.nativeEvent.actionName === "increment" ? 1 : -1)
        }
        style={{
          paddingVertical: 14,
          backgroundColor: colors.accent,
          alignItems: "center",
        }}
      >
        <Text tone="onAccent" variant="title">
          {option(0)?.label}
        </Text>
      </View>
      <Pressable
        accessibilityLabel={"Next " + label}
        disabled={options.length < 2}
        onPress={() => change(1)}
        style={{
          backgroundColor: colors.surface,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text>{option(1)?.label}</Text>
      </Pressable>
    </View>
  );
}
interface PopupProps {
  open: boolean;
  title: string;
  onDismiss: () => void;
  children: ReactNode;
}
export function FullScreenPopup({
  open,
  title,
  onDismiss,
  children,
}: PopupProps) {
  const { colors } = useTheme();
  usePhoneModal(open, onDismiss);
  const [retained, setRetained] = useState(open);
  if (open && !retained) setRetained(true);
  if (!retained && !open) return null;
  return (
    <Modal animationType="none" transparent visible onRequestClose={onDismiss}>
      <View
        style={{
          flex: 1,
          backgroundColor: "rgba(0,0,0,.7)",
          justifyContent: "center",
          paddingVertical: 48,
        }}
      >
        <PhonePage
          show={open}
          appear
          preset="swivel"
          onExited={() => setRetained(false)}
          style={{ maxHeight: "100%", backgroundColor: colors.background }}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 20, gap: 18 }}
          >
            <Text accessibilityRole="header" variant="title">
              {title}
            </Text>
            <PhoneScroll.Provider value={null}>{children}</PhoneScroll.Provider>
          </ScrollView>
        </PhonePage>
      </View>
    </Modal>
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
    <FullScreenPopup open={open} title={title} onDismiss={onDismiss}>
      <Text>{message}</Text>
      {actions ?? <Button label="close" onPress={onDismiss} />}
    </FullScreenPopup>
  );
}
export function ListPicker({
  label,
  options,
  value,
  onValueChange,
}: PickerProps) {
  const [open, setOpen] = useState(false);
  const full = options.length > 5;
  usePhoneModal(!full && open, () => setOpen(false));
  const list = options.map((o) => (
    <Button
      key={o.value}
      label={o.label}
      variant={value === o.value ? "accent" : "subtle"}
      accessibilityState={{ selected: value === o.value }}
      onPress={() => {
        setOpen(false);
        onValueChange(o.value);
      }}
    />
  ));
  return (
    <View style={{ gap: 4 }}>
      <Button
        disabled={!options.length}
        label={
          label +
          " · " +
          (options.find((o) => o.value === value)?.label ?? "choose")
        }
        variant="subtle"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
      />
      {full ? (
        <FullScreenPopup
          title={label}
          open={open}
          onDismiss={() => setOpen(false)}
        >
          {list}
          <Button label="cancel" onPress={() => setOpen(false)} />
        </FullScreenPopup>
      ) : (
        open && list
      )}
    </View>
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
        variant="subtle"
        label={
          label +
          " · " +
          (time
            ? formatTimeOfDay(value.getHours(), value.getMinutes())
            : formatShortDate(value))
        }
        onPress={() => {
          set(value);
          toggle(true);
        }}
      />
      <FullScreenPopup
        title={label}
        open={open}
        onDismiss={() => toggle(false)}
      >
        <View style={{ flexDirection: "row", gap: 8 }}>
          {dateFields(draft, time, minYear, maxYear).map((field, i) => (
            <LoopingSelector
              key={field.label}
              {...field}
              onValueChange={(v) => set(changeDatePart(draft, time, i, v))}
            />
          ))}
        </View>
        <Button
          label="done"
          onPress={() => {
            toggle(false);
            onValueChange(draft);
          }}
        />
        <Button variant="subtle" label="cancel" onPress={() => toggle(false)} />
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

export function SettingsPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <Stack>
        <PhonePart part="title">
          <Text accessibilityRole="header" variant="display">
            {title}
          </Text>
        </PhonePart>
        {children}
      </Stack>
    </ScrollView>
  );
}
export function ListItem({
  title,
  subtitle,
  onPress,
}: {
  title: string;
  subtitle?: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress}>
      <Text variant="title">{title}</Text>
      {subtitle && <Text tone="muted">{subtitle}</Text>}
    </Pressable>
  );
}

/** Keep commands outside the content scroll view, above the keyboard. */
export function PhoneScreen({
  header,
  children,
  bottom,
  scrollRef,
  followEnd = false,
}: {
  header?: ReactNode;
  children?: ReactNode;
  bottom?: ReactNode;
  scrollRef?: React.RefObject<React.ComponentRef<typeof ScrollView> | null>;
  followEnd?: boolean;
}) {
  const frame = useRef<React.ComponentRef<typeof View>>(null);
  const [top, offset] = useState(0);
  const local = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const ref = scrollRef ?? local;
  const reveal = () => {
    if (followEnd) ref.current?.scrollToEnd({ animated: false });
  };
  return (
    <View
      ref={frame}
      collapsable={false}
      style={{ flex: 1 }}
      onLayout={() => frame.current?.measureInWindow((_x, y) => offset(y))}
    >
      <KeyboardAvoidingView
        behavior="padding"
        keyboardVerticalOffset={top}
        style={{ flex: 1 }}
      >
        <View style={{ flex: 1, padding: 16 }}>
          {header}
          <ScrollView
            ref={ref}
            keyboardShouldPersistTaps="handled"
            style={{ flex: 1 }}
            contentContainerStyle={
              followEnd
                ? { flexGrow: 1, justifyContent: "flex-end" }
                : { flexGrow: 1 }
            }
            onContentSizeChange={reveal}
            onLayout={reveal}
          >
            <PhoneScroll.Provider value={followEnd ? null : ref}>
              {children}
            </PhoneScroll.Provider>
          </ScrollView>
          {bottom}
        </View>
      </KeyboardAvoidingView>
    </View>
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
  const { colors } = useTheme();
  return (
    <PhonePart
      part="bar"
      style={{
        marginHorizontal: -16,
        marginBottom: -16,
        paddingVertical: 4,
        paddingHorizontal: 44,
        backgroundColor: colors.surface,
        flexDirection: "row",
        justifyContent: "center",
        flexWrap: "wrap",
      }}
    >
      {commands.map(({ label, icon, disabled, onPress }) => (
        <Pressable
          key={label}
          disabled={disabled}
          accessibilityLabel={label}
          onPress={() => {
            expand(false);
            onPress();
          }}
          style={{
            alignItems: "center",
            justifyContent: "center",
            width: "25%",
            maxWidth: 80,
            paddingVertical: 5,
          }}
        >
          <View
            accessible={false}
            style={{
              alignItems: "center",
              justifyContent: "center",
              width: 36,
              height: 36,
              borderRadius: 18,
              borderWidth: 2,
              borderColor: colors.foreground,
            }}
          >
            {icon}
          </View>
          {expanded && (
            <Text style={{ fontSize: 13, textAlign: "center", marginTop: 4 }}>
              {label}
            </Text>
          )}
        </Pressable>
      ))}
      <Pressable
        accessibilityLabel="Command labels"
        accessibilityState={{ expanded }}
        onPress={() => expand(!expanded)}
        style={{
          position: "absolute",
          right: 0,
          top: 0,
          alignItems: "center",
          minWidth: 44,
        }}
      >
        <Text style={{ fontSize: 21, fontWeight: "600" }}>···</Text>
      </Pressable>
    </PhonePart>
  );
}
