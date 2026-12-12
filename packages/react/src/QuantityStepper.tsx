"use client";
import {
  forwardRef,
  useRef,
  useImperativeHandle,
  type ComponentPropsWithoutRef,
} from "react";
import { Button } from "./Button.js";

export interface QuantityStepperProps
  extends Omit<ComponentPropsWithoutRef<"div">, "children" | "onChange"> {
  /** Name of the item, used for the group and default button labels. */
  label: string;
  /** Controlled whole number between min and max. */
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
  /** A short visible call to action on the increment button at zero. */
  addText?: string;
  /** Use a single plus button at zero. @default true */
  collapseAtZero?: boolean;
  labels?: {
    add?: string;
    increase?: string;
    decrease?: string;
    remove?: string;
  };
}

/** The ref targets the persistent increment button. Consumers own the value and row removal. */
export const QuantityStepper = forwardRef<
  HTMLButtonElement,
  QuantityStepperProps
>(function QuantityStepper(
  {
    label,
    value,
    onValueChange,
    min = 0,
    max = Number.MAX_SAFE_INTEGER,
    disabled = false,
    collapseAtZero = true,
    addText,
    labels,
    className = "",
    ...props
  },
  ref,
) {
  if (
    ![min, max, value].every(Number.isSafeInteger) ||
    min < 0 ||
    value < min ||
    value > max
  )
    throw new RangeError(
      "QuantityStepper expects integers with 0 ≤ min ≤ value ≤ max.",
    );
  const plus = useRef<HTMLButtonElement>(null);
  const minus = useRef<HTMLButtonElement>(null);
  useImperativeHandle(ref, () => plus.current!, []);
  const collapsed = collapseAtZero && value === 0;
  // Return focus only if the disappearing control still owns it. A parent
  // removing the entire row owns the next focus destination.
  const less =
    value === 1 && min === 0
      ? labels?.remove ?? "Remove " + label
      : labels?.decrease ?? "Decrease " + label + " quantity";
  const more = collapsed
    ? labels?.add ?? addText ?? "Add " + label
    : labels?.increase ?? "Increase " + label + " quantity";
  const change = (n: number) => {
    if (!disabled && n >= min && n <= max) onValueChange(n);
  };
  return (
    <div
      role="group"
      aria-label={label}
      {...props}
      className={"wp-stepper " + className}
      data-collapsed={collapsed || undefined}
    >
      <span
        className="wp-stepper-range"
        inert={collapsed}
        aria-hidden={collapsed || undefined}
      >
        <Button
          ref={minus}
          disabled={disabled || collapsed}
          aria-disabled={value === min || undefined}
          aria-label={less}
          onClick={() => {
            if (
              value === 1 &&
              collapseAtZero &&
              min === 0 &&
              minus.current === document.activeElement
            ) {
              plus.current?.focus({ preventScroll: true });
            }
            change(value - 1);
          }}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path fill="currentColor" d="M2 9h16v2H2z" />
          </svg>
        </Button>
        <span
          aria-live="polite"
          aria-atomic="true"
          className="wp-stepper-value"
        >
          <span key={value}>{value}</span>
        </span>
      </span>
      <Button
        ref={plus}
        disabled={disabled}
        aria-disabled={value === max || undefined}
        aria-label={more}
        data-expanded-label={collapsed && addText ? true : undefined}
        onClick={() => change(value + 1)}
      >
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path fill="currentColor" d="M9 2h2v7h7v2h-7v7H9v-7H2V9h7z" />
        </svg>
        {collapsed && addText}
      </Button>
    </div>
  );
});
