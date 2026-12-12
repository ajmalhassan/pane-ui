import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import {
  PageHeader,
  Stack,
  Text,
} from "../../packages/react/src/Typography.js";

it("hydrates a native heading with independent context, description and actions", () => {
  const edit = vi.fn();
  const ref = createRef<HTMLDivElement>();
  const description = createRef<HTMLParagraphElement>();
  const ui = (
    <Stack gap="loose">
      <PageHeader
        ref={ref}
        id="profile"
        level={3}
        size="hero"
        context="People"
        heading={<em>Ada</em>}
        description={
          <Text as="p" ref={description}>
            Designer
          </Text>
        }
        actions={<button onClick={edit}>Edit</button>}
      />
    </Stack>
  );
  const container = document.body.appendChild(document.createElement("div"));
  container.innerHTML = renderToString(ui);
  const heading = screen.getByRole("heading", { name: "Ada", level: 3 });
  expect(heading.tagName).toBe("H3");
  const onRecoverableError = vi.fn();
  render(ui, { container, hydrate: true, onRecoverableError });
  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(screen.getByRole("heading")).toBe(heading);
  expect(ref.current).toBe(container.querySelector("div#profile"));
  expect(ref.current).toHaveAttribute("data-size", "hero");
  expect(description.current).toBe(screen.getByText("Designer"));
  expect(description.current?.tagName).toBe("P");
  const button = screen.getByRole("button", { name: "Edit" });
  for (const node of [
    screen.getByText("People"),
    description.current,
    button,
  ]) {
    expect(ref.current).toContainElement(node);
    expect(heading).not.toContainElement(node);
  }
  fireEvent.click(button);
  expect(edit).toHaveBeenCalledOnce();
});

it("keeps the default h1 and numeric slots when native props include children", () => {
  const props = { children: "Unexpected", className: "summary" };
  const { container } = render(
    <PageHeader
      {...props}
      heading={0}
      context={0}
      description={0}
      actions={0}
    />,
  );
  expect(screen.getByRole("heading", { name: "0" }).tagName).toBe("H1");
  expect(screen.getAllByText("0")).toHaveLength(4);
  expect(screen.queryByText("Unexpected")).toBeNull();
  expect(container.firstChild).toHaveClass("summary");
  expect(container.firstChild).toHaveAttribute("data-size", "standard");
});

it("keeps text semantics independent of the visual variant", () => {
  const { rerender } = render(<Text>Details</Text>);
  const span = screen.getByText("Details");
  expect(span.tagName).toBe("SPAN");
  expect(span).toHaveAttribute("data-variant", "body");
  rerender(
    <Text as="div" variant="title" lang="fr">
      Détails
    </Text>,
  );
  const title = screen.getByText("Détails");
  expect(title.tagName).toBe("DIV");
  expect(title).toHaveAttribute("data-variant", "title");
  expect(title).toHaveAttribute("lang", "fr");
  expect(screen.queryByRole("heading")).toBeNull();
});

it("forwards the stack ref and respects native visibility", () => {
  const ref = createRef<HTMLDivElement>();
  const { rerender } = render(
    <Stack ref={ref} hidden>
      Draft
    </Stack>,
  );
  expect(ref.current).toBe(screen.getByText("Draft"));
  expect(ref.current?.tagName).toBe("DIV");
  expect(ref.current).toHaveAttribute("data-gap", "normal");
  expect(ref.current).not.toBeVisible();
  rerender(
    <Stack ref={ref} gap="tight" width="app" inset>
      Published
    </Stack>,
  );
  expect(ref.current).toHaveAttribute("data-gap", "tight");
  expect(ref.current).toHaveAttribute("data-width", "app");
  expect(ref.current).toHaveAttribute("data-inset", "true");
  expect(ref.current).toBeVisible();
});
