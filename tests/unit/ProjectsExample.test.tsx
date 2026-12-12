import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { ProjectsExample } from "../../examples/shared/ProjectsExample";

it("returns focus on close and starts the next task with a fresh draft", async () => {
  const user = userEvent.setup();
  render(<ProjectsExample />);
  const toggle = screen.getByRole("button", { name: "New task" });
  await user.click(toggle);
  const title = () => screen.getByRole("textbox", { name: "Task name" });
  await user.type(title(), "Draft");
  await user.selectOptions(screen.getByLabelText("Assign to"), "Inez");
  await user.click(toggle);
  expect(toggle).toHaveFocus();
  expect(screen.queryByRole("form", { name: "New task" })).toBeNull();
  await user.click(toggle);
  expect(title()).toHaveFocus();
  expect(title()).toHaveValue("");
  expect(screen.getByLabelText("Assign to")).toHaveValue("Unassigned");
});

it("validates task names and adds a task to the board with the selected owner", async () => {
  const user = userEvent.setup();
  render(<ProjectsExample />);
  await user.click(screen.getByRole("button", { name: "New task" }));
  const form = screen.getByRole("form", { name: "New task" });
  const title = within(form).getByRole("textbox", { name: "Task name" });
  const submit = within(form).getByRole("button", { name: "Add task" });
  expect(title).toHaveFocus();

  await user.click(submit);
  expect(title).toHaveAccessibleDescription("Enter a task name.");
  expect(title).toHaveFocus();
  await user.type(title, "  Walk the East Loop  ");
  await user.click(submit);
  expect(title).toHaveAccessibleDescription(
    "A task with this name already exists.",
  );

  await user.clear(title);
  await user.type(title, "   Check tide timetable   ");
  await user.selectOptions(within(form).getByLabelText("Assign to"), "Inez");
  await user.click(submit);
  const queued = screen.getByRole("region", { name: "To do" });
  expect(
    within(queued).getByRole("heading", { name: "Check tide timetable" }),
  ).toBeVisible();
  expect(
    within(queued).getByRole("combobox", {
      name: "Stage for Check tide timetable",
    }),
  ).toHaveValue("queued");
  expect(screen.getByRole("status")).toHaveTextContent(
    "Check tide timetable added to To do.",
  );
  expect(screen.getByRole("button", { name: "New task" })).toHaveFocus();
  await user.selectOptions(screen.getByLabelText("Assignee"), "Inez");
  expect(
    within(queued).getByRole("heading", { name: "Check tide timetable" }),
  ).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Undo" }));
  expect(
    within(queued).queryByRole("heading", { name: "Check tide timetable" }),
  ).not.toBeInTheDocument();
});

it("moves stages, keeps focus on the moved task, and undoes the change", async () => {
  const user = userEvent.setup();
  render(<ProjectsExample />);
  const name = "Stage for Write the route notes";
  await user.selectOptions(screen.getByRole("combobox", { name }), "done");
  const done = screen.getByRole("region", { name: "Done" });
  expect(within(done).getByRole("combobox", { name })).toHaveFocus();
  expect(
    screen.getByRole("progressbar", { name: "Tasks done" }),
  ).toHaveAttribute("aria-valuenow", "3");
  expect(screen.getByRole("status")).toHaveTextContent(
    "Write the route notes moved to Done.",
  );

  const undo = screen.getByRole("button", { name: "Undo" });
  await user.click(undo);
  const active = screen.getByRole("region", { name: "In progress" });
  expect(within(active).getByRole("combobox", { name })).toHaveValue("active");
  expect(
    screen.getByRole("progressbar", { name: "Tasks done" }),
  ).toHaveAttribute("aria-valuenow", "2");
  expect(undo).toHaveFocus();
  expect(undo).toHaveAttribute("aria-disabled", "true");
});

it("combines assignee and text filters and recovers from an empty result", async () => {
  const user = userEvent.setup();
  render(<ProjectsExample />);
  const search = screen.getByRole("searchbox", { name: "Search tasks" });
  await user.selectOptions(screen.getByLabelText("Assignee"), "Jules");
  await user.type(search, "symbols");
  expect(screen.getByText("1 of 6 tasks shown")).toBeVisible();
  expect(
    screen.getByRole("heading", { name: "Proof the fold-out map" }),
  ).toBeVisible();
  expect(
    screen.queryByRole("heading", { name: "Select field photographs" }),
  ).not.toBeInTheDocument();

  await user.selectOptions(screen.getByLabelText("Assignee"), "Mara");
  expect(screen.getByText("0 of 6 tasks shown")).toBeVisible();
  expect(screen.getAllByText("No matching tasks.")).toHaveLength(3);

  await user.click(screen.getByRole("button", { name: "Clear filters" }));
  expect(search).toHaveFocus();
  expect(search).toHaveValue("");
  expect(screen.getByLabelText("Assignee")).toHaveValue("");
  expect(
    screen.getByRole("heading", { name: "Select field photographs" }),
  ).toBeVisible();
});
