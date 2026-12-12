"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import {
  PageHeader,
  Button,
  Field,
  List,
  Progress,
  Reflow,
  Text,
  Transition,
  Select,
  TextField,
  Theme,
} from "@pane-ui/react";
import s from "./Projects.module.css";

const stages = [
  { id: "queued", label: "To do" },
  { id: "active", label: "In progress" },
  { id: "done", label: "Done" },
] as const;
const people = ["Mara", "Jules", "Inez", "Unassigned"] as const;
type Person = (typeof people)[number];
type Stage = (typeof stages)[number]["id"];
type Task = {
  id: number;
  title: string;
  detail?: string;
  stage: Stage;
  person: Person;
};

const sample: Task[] = [
  {
    id: 1,
    title: "Walk the east loop",
    detail: "Mark steep grades and closed crossings.",
    stage: "queued",
    person: "Inez",
  },
  {
    id: 2,
    title: "Proof the fold-out map",
    detail: "Check type and trail symbols at actual size.",
    stage: "queued",
    person: "Jules",
  },
  {
    id: 3,
    title: "Draw trailhead landmarks",
    detail: "Create ink studies for the main entrances.",
    stage: "active",
    person: "Mara",
  },
  {
    id: 4,
    title: "Write the route notes",
    detail: "Include distance, terrain, and water stops.",
    stage: "active",
    person: "Inez",
  },
  {
    id: 5,
    title: "Select field photographs",
    detail: "Choose one view for each route.",
    stage: "done",
    person: "Jules",
  },
  {
    id: 6,
    title: "Confirm print specifications",
    detail: "A6 booklet with a two-color cover.",
    stage: "done",
    person: "Mara",
  },
];

export function ProjectsExample() {
  const uid = useId();
  const [tasks, setTasks] = useState(sample);
  const [previous, setPrevious] = useState<Task[] | null>(null);
  const [query, setQuery] = useState("");
  const [assignee, setAssignee] = useState("");
  const [composing, setComposing] = useState(false);
  const [title, setTitle] = useState("");
  const [owner, setOwner] = useState<Person>("Unassigned");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const nextId = useRef(sample.length + 1);
  const addButton = useRef<HTMLButtonElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const titleInput = useRef<HTMLInputElement>(null);
  const pendingFocus = useRef<number | null>(null);
  const stageControls = useRef(new Map<number, HTMLSelectElement>());
  const completed = tasks.filter(({ stage }) => stage === "done").length;
  const needle = query.trim().toLowerCase();
  const filtering = Boolean(needle || assignee);
  const shown = tasks.filter(
    (task) =>
      (!assignee || task.person === assignee) &&
      (!needle ||
        `${task.title} ${task.detail ?? ""}`.toLowerCase().includes(needle)),
  );

  useLayoutEffect(() => {
    if (composing) titleInput.current?.focus();
  }, [composing]);

  useLayoutEffect(() => {
    if (pendingFocus.current === null) return;
    stageControls.current.get(pendingFocus.current)?.focus();
    pendingFocus.current = null;
  }, [tasks]);

  function clearFilters() {
    setQuery("");
    setAssignee("");
  }

  function change(next: Task[], message: string) {
    setPrevious(tasks);
    setTasks(next);
    setStatus(message);
  }

  function openEditor() {
    setError("");
    setTitle("");
    setOwner("Unassigned");
    setComposing(true);
  }

  function closeEditor() {
    setComposing(false);
    addButton.current?.focus();
  }

  function addTask() {
    const name = title.trim();
    const duplicate = tasks.some(
      (task) => task.title.toLowerCase() === name.toLowerCase(),
    );
    if (!name || duplicate) {
      setError(
        duplicate
          ? "A task with this name already exists."
          : "Enter a task name.",
      );
      titleInput.current?.focus();
      return;
    }
    change(
      [
        ...tasks,
        { id: nextId.current++, title: name, stage: "queued", person: owner },
      ],
      `${name} added to To do.${filtering ? " Filters cleared to show the new task." : ""}`,
    );
    clearFilters();
    closeEditor();
  }

  function move(task: Task, stage: Stage) {
    if (task.stage === stage) return;
    pendingFocus.current = task.id;
    change(
      tasks.map((item) => (item.id === task.id ? { ...item, stage } : item)),
      `${task.title} moved to ${stages.find((item) => item.id === stage)?.label}.`,
    );
  }

  function undo() {
    if (!previous) return;
    setTasks(previous);
    setPrevious(null);
    setStatus("Last task change undone.");
  }

  return (
    <Theme mode="dark" className={s.project}>
      <header className={s.hero}>
        <PageHeader
          level={2}
          context="A trail guide for the coast"
          heading="field atlas"
          className={s.intro}
          description="Prepare a pocket guide to three headland walks, from field notes to first print."
        />
        <div className={s.summary}>
          <p>
            <Text variant="metric">
              {completed} of {tasks.length}
            </Text>{" "}
            tasks done
          </p>
          <Progress label="Tasks done" value={completed} max={tasks.length} />
        </div>
      </header>

      <div className={s.workspace}>
        <div className={s.toolbar}>
          <div className={s.filters}>
            <Field label="Search tasks">
              <TextField
                ref={searchInput}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </Field>
            <Field label="Assignee">
              <Select
                value={assignee}
                onChange={(event) => setAssignee(event.target.value)}
              >
                <option value="">Everyone</option>
                {people.map((person) => (
                  <option key={person}>{person}</option>
                ))}
              </Select>
            </Field>
          </div>
          <div className={s.actions}>
            <Button aria-disabled={!previous} onClick={undo}>
              Undo
            </Button>
            <Button
              ref={addButton}
              variant="accent"
              aria-expanded={composing}
              aria-controls={uid + "-editor"}
              onClick={composing ? closeEditor : openEditor}
            >
              {composing ? "Close task form" : "New task"}
            </Button>
          </div>
        </div>

        <Transition
          id={uid + "-editor"}
          show={composing}
          preset="slide"
          direction={composing ? "forward" : "backward"}
        >
          <form
            aria-label="New task"
            className={s.form}
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              addTask();
            }}
          >
            <Field label="Task name" error={error} required>
              <TextField
                ref={titleInput}
                value={title}
                maxLength={80}
                onChange={(event) => {
                  setTitle(event.target.value);
                  setError("");
                }}
              />
            </Field>
            <Field label="Assign to">
              <Select
                value={owner}
                onChange={(event) => setOwner(event.target.value as Person)}
              >
                {people.map((person) => (
                  <option key={person}>{person}</option>
                ))}
              </Select>
            </Field>
            <Button variant="accent" type="submit">
              Add task
            </Button>
          </form>
        </Transition>

        {filtering && (
          <div className={s.results}>
            <p>
              {shown.length} of {tasks.length} tasks shown
            </p>
            <Button
              variant="subtle"
              onClick={() => {
                clearFilters();
                searchInput.current?.focus();
              }}
            >
              Clear filters
            </Button>
          </div>
        )}
        <p role="status" className={s.status}>
          {status}
        </p>
        <Reflow className={s.board} duration={filtering ? 0 : undefined}>
          {stages.map(({ id, label }) => {
            const cards = shown.filter((task) => task.stage === id);
            return (
              <section
                key={id}
                className={s.column}
                data-stage={id}
                aria-labelledby={uid + id}
              >
                <header>
                  <h3 id={uid + id}>
                    <Text variant="title">{label}</Text>
                  </h3>
                  <span aria-label={`${cards.length} tasks`}>
                    {cards.length}
                  </span>
                </header>
                {cards.length ? (
                  <List className={s.cards}>
                    {cards.map((task) => (
                      <li
                        key={task.id}
                        data-reflow={task.id}
                        className={s.card}
                      >
                        <h4>{task.title}</h4>
                        {task.detail && <p>{task.detail}</p>}
                        <div className={s.owner}>
                          <span aria-hidden="true">
                            {task.person === "Unassigned"
                              ? "–"
                              : task.person[0]}
                          </span>
                          {task.person}
                        </div>
                        <Field
                          label={
                            <>
                              Stage{" "}
                              <span className={s.srOnly}>for {task.title}</span>
                            </>
                          }
                        >
                          <Select
                            value={task.stage}
                            ref={(element) => {
                              if (element)
                                stageControls.current.set(task.id, element);
                              else stageControls.current.delete(task.id);
                            }}
                            onChange={(event) =>
                              move(task, event.target.value as Stage)
                            }
                          >
                            {stages.map((option) => (
                              <option key={option.id} value={option.id}>
                                {option.label}
                              </option>
                            ))}
                          </Select>
                        </Field>
                      </li>
                    ))}
                  </List>
                ) : (
                  <p className={s.empty}>
                    {filtering
                      ? "No matching tasks."
                      : "No tasks in this stage."}
                  </p>
                )}
              </section>
            );
          })}
        </Reflow>
        <p className={s.note}>Sample project. Changes last for this session.</p>
      </div>
    </Theme>
  );
}
