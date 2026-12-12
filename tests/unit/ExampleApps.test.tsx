import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, expect, it } from "vitest";
import { SettingsExample } from "../../examples/shared/SettingsExample";
import { InboxExample } from "../../examples/shared/InboxExample";

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});

it("saves valid settings and resets edits to the last saved snapshot", async () => {
  const user = userEvent.setup();
  render(<SettingsExample />);
  const name = screen.getByRole("textbox", { name: "Display name" });
  await user.clear(name);
  await user.type(name, "Mira");
  await user.click(screen.getByRole("radio", { name: "Light" }));
  await user.click(screen.getByRole("button", { name: "Save changes" }));
  expect(screen.getByRole("status")).toHaveTextContent(
    "Settings saved for Mira",
  );
  await user.clear(name);
  await user.type(name, "Unsaved");
  await user.click(screen.getByRole("radio", { name: "Dark" }));
  await user.click(screen.getByRole("button", { name: "Reset changes" }));
  expect(name).toHaveValue("Mira");
  expect(screen.getByRole("radio", { name: "Light" })).toBeChecked();
});

it("blocks invalid settings with an associated error and preserves saved data", async () => {
  const user = userEvent.setup();
  render(<SettingsExample />);
  const email = screen.getByRole("textbox", { name: "Email address" });
  await user.clear(email);
  await user.type(email, "invalid");
  await user.click(screen.getByRole("button", { name: "Save changes" }));
  expect(email).toHaveAttribute("aria-invalid", "true");
  expect(email).toHaveAccessibleDescription(/valid email address/);
  expect(screen.queryByText(/Settings saved for/)).not.toBeInTheDocument();
});

it("filters mail, opens a message, marks it read and returns to the inbox", async () => {
  const user = userEvent.setup();
  render(<InboxExample />);
  expect(screen.getByText(/2 unread/)).toBeInTheDocument();
  await user.type(
    screen.getByRole("searchbox", { name: "Search messages" }),
    "Saturday",
  );
  await user.click(
    screen.getByRole("button", { name: /Saturday by the water/ }),
  );
  expect(
    screen.getByRole("heading", { name: "Saturday by the water" }),
  ).toHaveFocus();
  await user.click(screen.getByRole("button", { name: "Back to inbox" }));
  expect(
    screen.getByRole("button", { name: /Saturday by the water/ }),
  ).toHaveFocus();
  expect(screen.getByText(/1 unread/)).toBeInTheDocument();
  expect(
    screen.getByRole("searchbox", { name: "Search messages" }),
  ).toHaveValue("Saturday");
});

it("rejects empty compose, then sends a local message into the sent folder", async () => {
  const user = userEvent.setup();
  render(<InboxExample />);
  await user.click(screen.getByRole("button", { name: "Compose message" }));
  const dialog = screen.getByRole("dialog", { name: "new message" });
  await user.click(
    within(dialog).getByRole("button", { name: "Send message" }),
  );
  expect(within(dialog).getByRole("textbox", { name: "To" })).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await user.type(
    within(dialog).getByRole("textbox", { name: "To" }),
    "friend@example.com",
  );
  await user.type(
    within(dialog).getByRole("textbox", { name: "Subject" }),
    "Meet at noon",
  );
  await user.type(
    within(dialog).getByRole("textbox", { name: "Message" }),
    "See you at the station.",
  );
  await user.click(
    within(dialog).getByRole("button", { name: "Send message" }),
  );
  expect(screen.getByRole("status")).toHaveTextContent("Message saved to Sent");
  await user.click(screen.getByRole("button", { name: /Meet at noon/ }));
  expect(screen.getByText("See you at the station.")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Back to sent" }));
  expect(
    screen.getByRole("tab", { name: "sent", selected: true }),
  ).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /Meet at noon/ })).toHaveFocus();
  await user.click(screen.getByRole("button", { name: "Compose message" }));
  expect(screen.getByRole("textbox", { name: "Subject" })).toHaveValue("");
  expect(screen.getByRole("textbox", { name: "Message" })).toHaveValue("");
});

it("shows a useful empty search state", () => {
  render(<InboxExample />);
  fireEvent.change(screen.getByRole("searchbox", { name: "Search messages" }), {
    target: { value: "nothing matches this" },
  });
  expect(
    screen.getByRole("heading", { name: "No messages found" }),
  ).toBeInTheDocument();
});

it("switches folders by keyboard without replacing shared controls or losing the query", async () => {
  const user = userEvent.setup();
  render(<InboxExample />);
  const search = screen.getByRole("searchbox", { name: "Search messages" });
  const compose = screen.getByRole("button", { name: "Compose message" });
  await user.type(search, "library");
  const tabs = within(screen.getByRole("tablist", { name: "Message folders" }));
  const inbox = tabs.getByRole("tab", { name: "inbox", selected: true });
  inbox.focus();
  await user.keyboard("{ArrowRight}");
  expect(tabs.getByRole("tab", { name: "sent", selected: true })).toHaveFocus();
  expect(screen.getByRole("tabpanel")).toHaveAccessibleName("sent");
  expect(
    screen.getByRole("heading", { name: "No messages found" }),
  ).toBeVisible();
  expect(screen.getByRole("searchbox")).toBe(search);
  expect(screen.getByRole("button", { name: "Compose message" })).toBe(compose);
  await user.keyboard("{ArrowLeft}");
  expect(inbox).toHaveFocus();
  expect(search).toHaveValue("library");
  expect(
    screen.getByRole("button", { name: /Your book is ready/ }),
  ).toBeVisible();
});

it("keeps the settings form and focus in place while previewing a new accent", async () => {
  const user = userEvent.setup();
  render(<SettingsExample />);
  const form = screen.getByRole("form", { name: "Personal settings" });
  const accent = screen.getByRole("combobox", { name: "Accent color" });
  await user.selectOptions(accent, "violet");
  expect(accent).toHaveFocus();
  expect(form).toBe(screen.getByRole("form", { name: "Personal settings" }));
  expect(form.closest(".wp-theme")).toHaveAttribute("data-accent", "violet");
  expect(
    within(form)
      .getAllByRole("heading", { level: 3 })
      .map((node) => node.textContent?.trim()),
  ).toEqual(["profile", "appearance", "notifications"]);
});

it("returns to the empty-folder command when keeping a draft", async () => {
  const user = userEvent.setup();
  render(<InboxExample />);
  await user.click(screen.getByRole("tab", { name: "sent" }));
  const write = screen.getByRole("button", { name: "Write a message" });
  await user.click(write);
  await user.type(screen.getByRole("textbox", { name: "Subject" }), "Lunch");
  await user.click(screen.getByRole("button", { name: "Keep draft & close" }));
  expect(write).toHaveFocus();
  await user.click(screen.getByRole("button", { name: "Compose message" }));
  expect(screen.getByRole("textbox", { name: "Subject" })).toHaveValue("Lunch");
});
