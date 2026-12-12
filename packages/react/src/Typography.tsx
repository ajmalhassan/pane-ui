"use client";
import {
  createElement,
  forwardRef,
  type ComponentPropsWithoutRef,
  type ReactNode,
  type Ref,
} from "react";

export interface TextProps extends ComponentPropsWithoutRef<"span"> {
  /** Native element. Use p for standalone paragraphs. @default span */
  as?: "span" | "p" | "div";
  /** Use body (1rem), caption (0.875rem), lead (1.125rem), title (1.5–2rem inside a heading or action) and metric (1.375–2.75rem, tabular numbers). Native parent margins remain intact. @default body */
  variant?: "body" | "caption" | "lead" | "title" | "metric";
}

/** Theme typography for reading copy, supporting labels and values. Keeps the author's casing. */
export const Text = forwardRef<HTMLElement, TextProps>(function Text(
  { as: Tag = "span", variant = "body", className = "", ...props },
  ref,
) {
  return createElement(Tag, {
    ...props,
    ref,
    className: `wp-text ${className}`,
    "data-variant": variant,
  });
});

export interface StackProps extends ComponentPropsWithoutRef<"div"> {
  /** Fluid page padding. Use on the outer stack of a screen. @default false */
  inset?: boolean;
  /** Center a reading column (44rem) or an app (64rem). @default full */
  width?: "full" | "reading" | "app";
  /** Default gaps are tight (0.375rem), normal (1rem) and loose (2rem). @default normal */
  gap?: "tight" | "normal" | "loose";
}

/** Arrange content vertically with a shared spacing scale. Does not reset child margins. */
export const Stack = forwardRef<HTMLDivElement, StackProps>(function Stack(
  { gap = "normal", inset = false, width = "full", className = "", ...props },
  ref,
) {
  return (
    <div
      {...props}
      ref={ref}
      className={`wp-stack ${className}`}
      data-gap={gap}
      data-inset={inset || undefined}
      data-width={width}
    />
  );
});

export interface PageHeaderProps
  extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** Short page name. Use lowercase for navigation, preserve proper names. */
  heading: ReactNode;
  /** Leading navigation control aligned to the first line of the heading. */
  back?: ReactNode;
  /** Make the native heading programmatically focusable for screen changes. */
  headingRef?: Ref<HTMLHeadingElement>;
  /** Semantic level, independent of visual size. Use 2 inside an existing page. @default 1 */
  level?: 1 | 2 | 3 | 4;
  /** compact for a panel, standard for an app, hero for a landing page. @default standard */
  size?: "compact" | "standard" | "hero";
  /** Optional short label above the heading. */
  context?: ReactNode;
  /** Optional sentence below the heading. */
  description?: ReactNode;
  /** Related controls wrap below the heading on narrow surfaces. */
  actions?: ReactNode;
}

/** Start a screen with a fluid native heading, optional context and a separate action area. */
export const PageHeader = forwardRef<HTMLDivElement, PageHeaderProps>(
  function PageHeader(
    {
      heading,
      back,
      headingRef,
      level = 1,
      size = "standard",
      context,
      description,
      actions,
      className = "",
      ...props
    },
    ref,
  ) {
    const Heading = `h${level}` as const;
    const title = (
      <Heading
        ref={headingRef}
        tabIndex={headingRef ? -1 : undefined}
        className="wp-page-heading"
      >
        {heading}
      </Heading>
    );
    return (
      <div
        {...props}
        ref={ref}
        className={`wp-page-header ${className}`}
        data-size={size}
      >
        <Stack gap="tight">
          {context != null && (
            <Text as="div" variant="caption">
              {context}
            </Text>
          )}
          {back == null ? (
            title
          ) : (
            <div className="wp-page-title-row">
              <div className="wp-page-back">{back}</div>
              {title}
            </div>
          )}
          {description != null && (
            <Text as="div" variant="lead">
              {description}
            </Text>
          )}
        </Stack>
        {actions != null && <div className="wp-page-actions">{actions}</div>}
      </div>
    );
  },
);

export type SplitProps = ComponentPropsWithoutRef<"div">;
/** Two equal panes for related content. Stack in reading order below 40rem. */
export const Split = forwardRef<HTMLDivElement, SplitProps>(function Split(
  { className = "", ...props },
  ref,
) {
  return <div {...props} className={"wp-split " + className} ref={ref} />;
});
