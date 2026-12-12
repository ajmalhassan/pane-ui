"use client";
import { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  QuantityStepper,
  MessageBanner,
  Theme,
  Text,
  BackLink,
  ButtonLink,
  Transition,
  type TransitionDirection,
  EmptyState,
  Stack,
  PageHeader,
} from "@pane-ui/react";
import {
  bySlug,
  products,
  windows,
  itemCount,
  type Line,
  type Order,
} from "./market";
import s from "./market.module.css";

const glyphs = {
  cart: "M2 4h3l3 12h11l3-9H6M10 20a1 1 0 1 1-2 0 1 1 0 0 1 2 0M20 20a1 1 0 1 1-2 0 1 1 0 0 1 2 0",
  orders: "M5 3h14v18l-3.5-2-3.5 2-3.5-2L5 21zM9 8h6M9 12h4",
  arrow: "M3 12h17m-6-6 6 6-6 6",
  search: "M17 10a7 7 0 1 0-14 0 7 7 0 0 0 14 0M15 15l6 6",
  pin: "M20 10q0 5-8 12-8-7-8-12a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  check: "M4 12l5 5L20 6",
  sun: "M12 2v20M2 12h20M5 5l14 14M19 5 5 19",
};
export function Icon({
  name,
  size = 22,
}: {
  name: keyof typeof glyphs;
  size?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={glyphs[name]} />
    </svg>
  );
}

type Snapshot = { cart: Line[]; orders: Order[] };
type State = Snapshot & {
  pins: string[];
  togglePin: (slug: string) => void;
  ready: boolean;
  save: (snapshot: Snapshot) => void;
  home: string;
  setHome: (url: string) => void;
};
const Context = createContext<State | null>(null);
export const useStore = () => useContext(Context)!;
const key = "plum-v1";
function validLines(lines: Line[]) {
  return (
    Array.isArray(lines) &&
    lines.length <= products.length &&
    lines.every(
      (l) =>
        l &&
        bySlug(l.slug) &&
        Number.isInteger(l.qty) &&
        l.qty >= 1 &&
        l.qty <= 12,
    ) &&
    new Set(lines.map((l) => l.slug)).size === lines.length
  );
}
function parse(raw: string | null): Snapshot {
  if (!raw) return { cart: [], orders: [] };
  const { cart, orders } = JSON.parse(raw);
  if (
    !validLines(cart) ||
    !Array.isArray(orders) ||
    !orders.every(
      (o) =>
        o &&
        typeof o.id === "string" &&
        /^[a-f0-9-]{36}$/.test(o.id) &&
        Number.isSafeInteger(o.time) &&
        Number.isSafeInteger(o.total) &&
        windows.some((w) => w.value === o.window) &&
        validLines(o.lines) &&
        o.lines.length > 0,
    )
  )
    throw Error();
  return { cart, orders };
}
// The layout survives App Router navigations. Only animate a new route,
// never the initial server render, query edits or quantity changes.
function depth(path: string) {
  if (path === "/") return 0;
  if (path.startsWith("/product/") || path === "/orders") return 1;
  if (path === "/cart") return 2;
  if (path === "/checkout") return 3;
  return 4;
}
const Returning = createContext(false);
export const useReturning = () => useContext(Returning);
function RouteSurface({
  path,
  children,
}: {
  path: string;
  children: React.ReactNode;
}) {
  const [route, setRoute] = useState<{
    path: string;
    direction: TransitionDirection;
    appear: boolean;
  }>({ path, direction: "forward", appear: false });
  if (route.path !== path)
    setRoute({
      path,
      direction: depth(path) < depth(route.path) ? "backward" : "forward",
      appear: true,
    });
  return (
    <Transition
      key={path}
      show
      preset="slide"
      direction={route.direction}
      appear={route.appear}
    >
      <Returning.Provider value={route.appear && path === "/"}>
        {children}
      </Returning.Provider>
    </Transition>
  );
}
export function Store({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<Snapshot>({ cart: [], orders: [] });
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [home, setHome] = useState("/");
  const path = usePathname();
  const [pins, setPins] = useState<string[]>([]);
  function togglePin(slug: string) {
    const next = pins.includes(slug)
      ? pins.filter((s) => s !== slug)
      : [slug, ...pins];
    setPins(next);
    try {
      localStorage.setItem("plum-pins", JSON.stringify(next));
    } catch {
      setError("Pins are temporary in this browser.");
    }
  }
  useEffect(() => {
    const readPins = () => {
      try {
        const saved: unknown = JSON.parse(
          localStorage.getItem("plum-pins") || "[]",
        );
        setPins(
          Array.isArray(saved)
            ? Array.from(
                new Set(
                  saved.filter(
                    (p): p is string => typeof p === "string" && !!bySlug(p),
                  ),
                ),
              )
            : [],
        );
      } catch {
        setPins([]);
      }
    };
    readPins();
    const sync = (e: StorageEvent) => {
      if (!e.key || e.key === "plum-pins") readPins();
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  useEffect(() => {
    const read = () => {
      try {
        setData(parse(localStorage.getItem(key)));
      } catch {
        setError("Unable to load this browser’s saved cart and orders.");
      }
    };
    read();
    setReady(true);
    const sync = (e: StorageEvent) => {
      if (!e.key || e.key === key) read();
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  function save(next: Snapshot) {
    setData(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setError("");
    } catch {
      setError(
        "Storage unavailable. Your cart and receipts will last until you reload.",
      );
    }
  }
  const count = itemCount(data.cart);
  return (
    <Context.Provider
      value={{ ...data, ready, save, home, setHome, pins, togglePin }}
    >
      <Theme mode="dark" accent="violet" className={s.market}>
        <a className={s.skip} href="#main">
          Skip to content
        </a>
        <header>
          <nav aria-label="Main" className={s.nav}>
            <Link className={s.logo} href="/" aria-label="Plum Market home">
              <img src="/plum.svg" alt="" width="32" height="34" />
              plum
            </Link>
            <span className={s.location}>
              <Icon name="pin" size={17} /> Portland, OR
            </span>
            {path !== "/" && (
              <>
                <Link
                  className={s.orders}
                  href="/orders"
                  aria-current={path.startsWith("/orders") ? "page" : undefined}
                >
                  <Icon name="orders" size={20} /> Orders
                </Link>
                <Link
                  className={s.cart}
                  href="/cart"
                  aria-current={path === "/cart" ? "page" : undefined}
                >
                  <Icon name="cart" size={20} /> Cart <b>{count}</b>
                </Link>
              </>
            )}
          </nav>
        </header>
        <div className={s.sr} role="status">
          {ready &&
            "Cart updated. " + count + " " + (count === 1 ? "item" : "items")}
        </div>
        <main className={s.main} id="main">
          {error && (
            <MessageBanner tone="warning" announcement="polite">
              {error}
            </MessageBanner>
          )}
          <RouteSurface path={path}>{children}</RouteSurface>
        </main>
        <footer className={s.footer}>
          Plum Market · Portland, OR{" "}
          <Text variant="caption">Demo store · No payments or deliveries</Text>
        </footer>
      </Theme>
    </Context.Provider>
  );
}

export function Back({ href, label }: { href: string; label: string }) {
  return <BackLink as={Link} href={href} label={label} className={s.back} />;
}
export function Adjust({
  slug,
  large = false,
  row = false,
}: {
  slug: string;
  large?: boolean;
  row?: boolean;
}) {
  const { cart, orders, save, ready } = useStore();
  const item = bySlug(slug)!;
  const n = cart.find((l) => l.slug === slug)?.qty || 0;
  function change(qty: number) {
    const next = n
      ? cart
          .map((l) => (l.slug === slug ? { slug, qty } : l))
          .filter((l) => l.qty > 0)
      : [...cart, { slug, qty }];
    if (!qty && row) {
      const i = cart.findIndex((l) => l.slug === slug);
      const target = next[i] || next[i - 1];
      requestAnimationFrame(() => {
        const control = target
          ? document
              .getElementById("qty-" + target.slug)
              ?.querySelector("button")
          : document.getElementById("empty");
        control?.focus();
      });
    }
    save({ cart: next, orders });
  }
  return (
    <QuantityStepper
      id={row ? "qty-" + slug : undefined}
      label={item.name}
      value={n}
      max={12}
      onValueChange={change}
      disabled={!ready}
      addText={large ? "Add to cart" : undefined}
      labels={{
        add: large ? "Add to cart" : "Add " + item.name + " to cart",
        remove: "Remove " + item.name + " from cart",
      }}
    />
  );
}
export function Blank({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <EmptyState
      headingLevel={2}
      title={title}
      description={description}
      icon={<Icon name="cart" size={40} />}
      actions={
        <ButtonLink as={Link} variant="accent" href="/" id="empty">
          Shop groceries <Icon name="arrow" />
        </ButtonLink>
      }
    />
  );
}
export function Waiting() {
  return (
    <Text as="p" role="status">
      Loading your market…
    </Text>
  );
}
export function Screen({
  title,
  children,
  back = "/",
  label = "Shop groceries",
}: {
  title: string;
  children: React.ReactNode;
  back?: string;
  label?: string;
}) {
  return (
    <Stack gap="loose" width="app">
      <Back href={back} label={label} />
      <PageHeader heading={title} />
      {children}
    </Stack>
  );
}
