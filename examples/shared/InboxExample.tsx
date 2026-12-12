"use client";
import { useEffect, useId, useRef, useState } from "react";
import {
  BackButton,
  Button,
  Dialog,
  EmptyState,
  Field,
  List,
  ListItem,
  MessageBanner,
  PageHeader,
  Pivot,
  PivotList,
  PivotPanel,
  PivotTrigger,
  SectionHeader,
  Stack,
  Switch,
  Text,
  TextArea,
  TextField,
  Theme,
  ViewTransition,
} from "@pane-ui/react";
import { validateForm } from "./formValidation";
import styles from "./Examples.module.css";

type Message = {
  id: number;
  person: string;
  address: string;
  subject: string;
  body: string;
  time: string;
  read: boolean;
  source?: string;
  folder: "inbox" | "sent";
};
const initialMessages: Message[] = [
  {
    id: 1,
    person: "Sam Rivera",
    address: "sam@example.com",
    subject: "Saturday by the water",
    body: "The forecast looks lovely for Saturday. Let’s meet by the old boathouse at ten, walk along the water and find somewhere for lunch.\n\nBring your camera — the morning light should be beautiful.\n\nSam",
    time: "9:41 AM",
    read: false,
    folder: "inbox",
  },
  {
    id: 2,
    person: "June Park",
    address: "june@example.com",
    subject: "A few ideas for the studio",
    body: "I sketched a few options for the reading corner: a long shelf, a warm lamp and a place to leave notes.\n\nLet’s choose one together when you’re next in.\n\nJune",
    time: "8:15 AM",
    read: false,
    folder: "inbox",
  },
  {
    id: 3,
    person: "Northside Library",
    address: "hello@example.com",
    subject: "Your book is ready",
    body: "The book you reserved is waiting at the front desk. We’ll hold it through Friday.\n\nOur opening hours are 9 AM to 6 PM. See you soon!",
    time: "Yesterday",
    read: true,
    folder: "inbox",
  },
  {
    id: 4,
    person: "Stephen",
    address: "stephen@example.com",
    subject: "Burning platform",
    body: "“We too, are standing on a ‘burning platform’.”\n\nA small nod to the February 2011 memo. Some messages change everything.",
    time: "9 Feb 2011",
    read: true,
    folder: "inbox",
    source: "https://www.wired.com/2011/02/nokia-burning-platform/",
  },
];
const folders = ["inbox", "sent"] as const;
const emptyDraft = { to: "", subject: "", body: "" };

export function InboxExample() {
  const id = useId();
  const [messages, setMessages] = useState(initialMessages);
  const [folder, setFolder] = useState("inbox");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const [composing, setComposing] = useState(false);
  const [draft, setDraft] = useState(emptyDraft);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const [dark, setDark] = useState(true);
  const composeRef = useRef<HTMLButtonElement>(null);
  const sent = useRef(false);
  const composeOpener = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const recipientRef = useRef<HTMLInputElement>(null);
  const detailRef = useRef<HTMLHeadingElement>(null);
  const rows = useRef(new Map<number, HTMLButtonElement>());
  const returnTo = useRef<number | null>(null);
  useEffect(() => {
    if (selected !== null) detailRef.current?.focus();
    else if (returnTo.current !== null) {
      (rows.current.get(returnTo.current) ?? searchRef.current)?.focus();
      returnTo.current = null;
    }
  }, [selected]);
  const message = messages.find((item) => item.id === selected);
  const search = query.trim().toLowerCase();
  const matches = messages.filter((item) =>
    `${item.person} ${item.address} ${item.subject} ${item.body}`
      .toLowerCase()
      .includes(search),
  );
  function compose(event: React.MouseEvent<HTMLButtonElement>) {
    // Preserve the submitted text through the exit. Closing a draft keeps it.
    if (sent.current) {
      setDraft(emptyDraft);
      sent.current = false;
    }
    composeOpener.current = event.currentTarget;
    setNotice("");
    setComposing(true);
  }
  function updateDraft(key: keyof typeof draft, value: string) {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
  }
  function renderMessage(item: Message) {
    return (
      <ListItem
        key={item.id}
        className={styles.messageRow}
        data-unread={!item.read || undefined}
        leading={
          <span className={styles.avatar} aria-hidden="true">
            <Text variant="title">
              {item.person
                .split(" ")
                .slice(0, 2)
                .map((part) => part[0])
                .join("")
                .toUpperCase()}
            </Text>
          </span>
        }
        title={item.subject}
        description={item.person}
        meta={`${!item.read ? "Unread · " : ""}${item.time}`}
        action={{
          type: "button",
          props: {
            ref: (node) => {
              if (node) rows.current.set(item.id, node);
              else rows.current.delete(item.id);
            },
            onClick: () => {
              setSelected(item.id);
              setMessages((current) =>
                current.map((entry) =>
                  entry.id === item.id ? { ...entry, read: true } : entry,
                ),
              );
            },
          },
        }}
      />
    );
  }

  function folderPanel(name: Message["folder"]) {
    const items = messages.filter((item) => item.folder === name);
    const visible = matches.filter((item) => item.folder === name);
    return (
      <PivotPanel key={name} value={name}>
        <Stack>
          <Text as="p" variant="caption" aria-live="polite">
            {name === "inbox"
              ? `${items.filter((item) => !item.read).length} unread`
              : `${items.length} sent`}{" "}
            · {visible.length} shown
          </Text>
          {visible.length ? (
            <List
              aria-label={name === "inbox" ? "Inbox messages" : "Sent messages"}
            >
              {visible.map(renderMessage)}
            </List>
          ) : (
            <EmptyState
              title={search ? "No messages found" : "No sent messages yet"}
              description={
                search
                  ? "Try a person’s name or another word."
                  : "Compose a message to start a conversation."
              }
              actions={
                search ? (
                  <Button
                    onClick={() => {
                      setQuery("");
                      searchRef.current?.focus();
                    }}
                  >
                    Clear search
                  </Button>
                ) : (
                  <Button onClick={compose}>Write a message</Button>
                )
              }
            />
          )}
        </Stack>
      </PivotPanel>
    );
  }

  return (
    <Theme mode={dark ? "dark" : "light"} className={styles.example}>
      <Stack inset width="app" gap="loose">
        <PageHeader
          level={2}
          context="alex@example.com"
          heading="mail"
          actions={
            <div className={styles.actions}>
              <Switch
                label="Dark theme"
                checked={dark}
                onChange={(event) => setDark(event.target.checked)}
              />
              <Button ref={composeRef} onClick={compose}>
                Compose message
              </Button>
            </div>
          }
        />
        {notice && (
          <MessageBanner tone="success" announcement="polite">
            {notice}
          </MessageBanner>
        )}
        <ViewTransition
          viewKey={message ? `message-${message.id}` : "folders"}
          direction={message ? "forward" : "backward"}
        >
          {message ? (
            <article aria-labelledby={`${id}-subject-${message.id}`}>
              <Stack width="reading" gap="loose">
                <BackButton
                  label={`Back to ${message.folder}`}
                  onClick={() => {
                    returnTo.current = message.id;
                    setSelected(null);
                  }}
                />
                <Stack gap="tight">
                  <Text variant="caption">
                    {message.folder === "sent"
                      ? `To ${message.address}`
                      : `From ${message.person} · ${message.address}`}{" "}
                    · {message.time}
                  </Text>
                  <SectionHeader
                    level={3}
                    className={styles.subject}
                    ref={detailRef}
                    tabIndex={-1}
                    id={`${id}-subject-${message.id}`}
                  >
                    {message.subject}
                  </SectionHeader>
                </Stack>
                <Text as="p" variant="lead" className={styles.messageBody}>
                  {message.body}
                </Text>
                {message.source && (
                  <a
                    className={styles.source}
                    href={message.source}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Read the original story ↗
                  </a>
                )}
              </Stack>
            </article>
          ) : (
            <Pivot value={folder} onValueChange={setFolder}>
              <div className={styles.toolbar}>
                <PivotList aria-label="Message folders">
                  {folders.map((name) => (
                    <PivotTrigger key={name} value={name}>
                      {name}
                    </PivotTrigger>
                  ))}
                </PivotList>
                <Field label="Search messages" className={styles.search}>
                  <TextField
                    ref={searchRef}
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="People, subjects, words…"
                  />
                </Field>
              </div>
              {folders.map(folderPanel)}
            </Pivot>
          )}
        </ViewTransition>
        <Text as="p" variant="caption">
          Messages stay in this page session and are never delivered.
        </Text>
      </Stack>
      <Dialog
        open={composing}
        onOpenChange={setComposing}
        title="new message"
        description="Save a message to your local Sent folder."
        initialFocusRef={recipientRef}
        finalFocusRef={composeOpener}
      >
        <form
          className={styles.compose}
          aria-label="Compose message"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            const nextErrors = validateForm(event.currentTarget);
            setErrors(nextErrors);
            if (Object.keys(nextErrors).length) return;
            setMessages((current) => [
              {
                id: Math.max(...current.map((item) => item.id), 0) + 1,
                person: draft.to.trim(),
                address: draft.to.trim(),
                subject: draft.subject.trim(),
                body: draft.body.trim(),
                time: "Just now",
                read: true,
                folder: "sent",
              },
              ...current,
            ]);
            // Sending removes the empty-folder opener. Restore the persistent command.
            composeOpener.current = composeRef.current;
            sent.current = true;
            setComposing(false);
            setFolder("sent");
            setSelected(null);
            setQuery("");
            setNotice("Message saved to Sent. This demo does not send email.");
          }}
        >
          <Field label="To" required error={errors.to}>
            <TextField
              ref={recipientRef}
              name="to"
              type="email"
              value={draft.to}
              onChange={(event) => updateDraft("to", event.target.value)}
              placeholder="friend@example.com"
            />
          </Field>
          <Field label="Subject" required error={errors.subject}>
            <TextField
              name="subject"
              maxLength={160}
              value={draft.subject}
              onChange={(event) => updateDraft("subject", event.target.value)}
            />
          </Field>
          <Field label="Message" required error={errors.body}>
            <TextArea
              name="body"
              rows={5}
              maxLength={4000}
              value={draft.body}
              onChange={(event) => updateDraft("body", event.target.value)}
            />
          </Field>
          <div className={styles.actions}>
            <Button type="submit" variant="accent">
              Send message
            </Button>
            <Button onClick={() => setComposing(false)}>
              Keep draft & close
            </Button>
          </div>
        </form>
      </Dialog>
    </Theme>
  );
}
