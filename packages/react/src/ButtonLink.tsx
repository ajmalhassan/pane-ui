"use client";
import {
  forwardRef,
  type ComponentPropsWithRef,
  type ComponentPropsWithoutRef,
  type ComponentType,
} from "react";
import { BackIcon } from "./BackIcon.js";
import type { ButtonProps } from "./Button.js";
import { usePressTilt } from "./usePressTilt.js";

/** Router links must render one anchor and forward native props, children and ref. */
export type LinkComponent = ComponentType<
  ComponentPropsWithRef<"a"> & { href: string }
>;

export interface ButtonLinkProps extends ComponentPropsWithoutRef<"a"> {
  href: string;
  /** Optional router component, for example next/link. */
  as?: LinkComponent;
  variant?: ButtonProps["variant"];
}
/** A destination with button styling and native anchor behavior. */
export const ButtonLink = forwardRef<HTMLAnchorElement, ButtonLinkProps>(
  function ButtonLink(
    { as: Link = "a", variant = "outlined", className = "", ...props },
    ref,
  ) {
    const tilt = usePressTilt<HTMLAnchorElement>(props);
    return (
      <Link
        {...props}
        {...tilt}
        ref={ref}
        className={`wp-pressable wp-button ${className}`}
        data-variant={variant}
      />
    );
  },
);
export interface BackLinkProps
  extends Omit<ButtonLinkProps, "variant" | "children"> {
  /** Visible destination label. */
  label: string;
}
/** One link for the circular Back glyph and its destination. */
export const BackLink = forwardRef<HTMLAnchorElement, BackLinkProps>(
  function BackLink({ label, className = "", ...props }, ref) {
    return (
      <ButtonLink
        {...props}
        ref={ref}
        className={`wp-back-link ${className}`}
        variant="subtle"
      >
        <BackIcon />
        {label}
      </ButtonLink>
    );
  },
);
