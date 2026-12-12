"use client";
import { useEffect, useRef, useState } from "react";
import {
  PageHeader,
  Pivot,
  PivotList,
  PivotPanel,
  PivotTrigger,
  TextField,
  TileBoard,
  BoardLink,
  ContentTile,
  TileCollection,
  EmptyState,
  Button,
  ButtonLink,
  Transition,
} from "@pane-ui/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  aisles,
  products,
  money,
  bySlug,
  itemCount,
  amount,
  type Product,
} from "./market";
import { Adjust, Icon, useStore, useReturning } from "./store";
import s from "./market.module.css";

function savePosition(slug: string) {
  try {
    sessionStorage.setItem(
      "plum-return",
      JSON.stringify({ slug, y: scrollY, url: location.href }),
    );
  } catch {}
}
type OpenTile = React.MouseEventHandler<HTMLAnchorElement>;
function ProductTile({
  product: p,
  open,
}: {
  product: Product;
  open: OpenTile;
}) {
  const price = money(p.price);
  return (
    <ContentTile
      style={{ backgroundColor: p.color }}
      className={s.product}
      action={<Adjust slug={p.slug} />}
    >
      <BoardLink
        as={Link}
        href={"/product/" + p.slug}
        label={p.name}
        data-product={p.slug}
        onClick={open}
        aria-label={[p.name, price, p.unit, p.was ? "was " + money(p.was) : ""]
          .join(", ")
          .replace(/, $/, "")}
        context={
          <>
            {price}
            {p.was && <del className={s.was}>{money(p.was)}</del>}
          </>
        }
      >
        <img src={"/" + p.slug + ".svg"} alt="" />
      </BoardLink>
    </ContentTile>
  );
}

function MarketBoard({
  open,
  leaving,
  finish,
}: {
  open: OpenTile;
  leaving: boolean;
  finish: () => void;
}) {
  const { cart, orders, pins } = useStore();
  const count = itemCount(cart);
  const cartTile = useRef<HTMLAnchorElement>(null);
  const [pastHub, setPastHub] = useState(false);
  useEffect(() => {
    if (!cartTile.current || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) =>
      setPastHub(entry.boundingClientRect.bottom <= 0),
    );
    observer.observe(cartTile.current);
    return () => observer.disconnect();
  }, []);

  const last = orders[0];
  const favorite = bySlug(pins[0]);
  const picked = favorite ?? bySlug("oranges")!;
  const recent = last && bySlug(last.lines[0]?.slug);
  const total = money(amount(cart));
  return (
    <>
      <TileBoard
        linearize
        appear
        show={!leaving}
        retainSpace
        direction={leaving ? "forward" : "backward"}
        onExited={finish}
        className={s.hub}
        aria-label="Market highlights"
        role="group"
        groups={[
          {
            rows: ["grove grove cart"],
            items: [
              {
                id: "grove",
                content: (
                  <BoardLink
                    as={Link}
                    label={picked.name}
                    className={s.grove}
                    href={"/product/" + picked.slug}
                    data-product="feature"
                    onClick={open}
                    aria-label={
                      (favorite ? "Pinned, " : "") +
                      picked.name +
                      ", " +
                      money(picked.price) +
                      ", " +
                      picked.unit
                    }
                    artwork={
                      <img
                        className={favorite ? s.favorite : undefined}
                        src={
                          favorite ? "/" + favorite.slug + ".svg" : "/grove.svg"
                        }
                        alt=""
                      />
                    }
                    bodyClassName={s.headline}
                  >
                    <span>{favorite ? "pinned" : "citrus season"}</span>
                    <small>
                      {money(picked.price)} · {picked.unit}
                    </small>
                  </BoardLink>
                ),
              },
              {
                id: "cart",
                content: (
                  <BoardLink
                    as={Link}
                    ref={cartTile}
                    className={s.cart}
                    updateKey={count + "-" + total}
                    labelClassName={s.darkCaption}
                    label="cart"
                    aria-label={"Cart " + count + ", " + total}
                    href="/cart"
                    onClick={open}
                    bodyClassName={s.stat}
                  >
                    <span>
                      <Icon name="cart" size={40} />
                      {count}
                    </span>
                    <small>{total}</small>
                  </BoardLink>
                ),
              },
            ],
          },
          {
            rows: ["orders daily daily"],
            items: [
              {
                id: "orders",
                content: (
                  <BoardLink
                    as={Link}
                    className={s.ordersTile}
                    updateKey={orders.length}
                    label="orders"
                    aria-label={
                      "Orders, " +
                      orders.length +
                      " saved" +
                      (last ? ", last total " + money(last.total) : "")
                    }
                    bodyClassName={s.stat}
                    href="/orders"
                    onClick={open}
                  >
                    <span>
                      <Icon name="orders" size={40} />
                      {orders.length || null}
                    </span>
                    {last && <small>{money(last.total)}</small>}
                  </BoardLink>
                ),
              },
              {
                id: "daily",
                content: recent ? (
                  <BoardLink
                    as={Link}
                    className={s.latest}
                    labelClassName={s.darkCaption}
                    href={"/orders/" + last.id}
                    onClick={open}
                    label="latest receipt"
                    aria-label={
                      "Latest receipt, " +
                      recent.name +
                      ", " +
                      money(last.total)
                    }
                    bodyClassName={s.headline}
                    artwork={<img src={"/" + recent.slug + ".svg"} alt="" />}
                  >
                    <span key={last.id}>{money(last.total)}</span>
                    <small>
                      {itemCount(last.lines)}{" "}
                      {itemCount(last.lines) === 1 ? "item" : "items"}
                    </small>
                  </BoardLink>
                ) : (
                  <BoardLink
                    as={Link}
                    className={s.latest}
                    labelClassName={s.darkCaption}
                    href="/product/bagels"
                    data-product="special"
                    onClick={open}
                    label="Sesame bagels"
                    aria-label={
                      "Sesame bagels, " +
                      money(bySlug("bagels")!.price) +
                      " for four"
                    }
                    bodyClassName={s.headline}
                    artwork={<img src="/bagels.svg" alt="" />}
                  >
                    <span>fresh baked</span>
                    <small>{money(bySlug("bagels")!.price)} · 4 pack</small>
                  </BoardLink>
                ),
              },
            ],
          },
        ]}
      />
      <Transition
        show={pastHub && count > 0 && !leaving}
        className={s.quickCart}
        preset="fade"
        duration={150}
      >
        <ButtonLink as={Link} href="/cart" onClick={open} variant="accent">
          <Icon name="cart" /> View cart ({count}) · {total}
        </ButtonLink>
      </Transition>
    </>
  );
}
export function Catalogue({
  query,
  department,
}: {
  query: string;
  department: string;
}) {
  const { setHome, pins } = useStore();
  const [search, setSearch] = useState(query);
  const [aisle, setAisle] = useState(department);
  const router = useRouter();
  const [destination, setDestination] = useState("");
  const open: OpenTile = (event) => {
    if (
      event.button !== 0 ||
      event.defaultPrevented ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.shiftKey
    )
      return;
    event.preventDefault();
    const link = event.currentTarget;
    if (link.dataset.product) savePosition(link.dataset.product);
    setDestination(link.pathname);
  };
  const input = useRef<HTMLInputElement>(null);
  // Only the initial visible collection joins the hub entrance. Filtering
  // back from zero results and changing aisles already have their own motion.
  const returning = useReturning();
  const [entering, setEntering] = useState(returning);
  useEffect(() => setEntering(false), []);
  useEffect(() => {
    setSearch(query);
    setAisle(department);
  }, [query, department]);
  useEffect(() => {
    setHome(location.pathname + location.search);
    try {
      const { slug, y, url } = JSON.parse(
        sessionStorage.getItem("plum-return") || "{}",
      );
      sessionStorage.removeItem("plum-return");
      if (
        url !== location.href ||
        (!["feature", "special"].includes(slug) && !bySlug(slug))
      )
        return;
      const panel = document.querySelector<HTMLElement>(
        '[role="tabpanel"]:not([hidden])',
      );
      const feature = document.querySelector<HTMLAnchorElement>(
        "[data-product=feature]",
      );
      const root = slug === "feature" || slug === "special" ? document : panel;
      const focus = root?.querySelector<HTMLAnchorElement>(
        '[data-product="' + slug + '"]',
      );
      if (focus)
        requestAnimationFrame(() => {
          if (
            document.activeElement === feature ||
            document.activeElement === input.current ||
            document.activeElement === document.body ||
            document.activeElement === document.getElementById("main")
          ) {
            scrollTo(0, y);
            focus.focus({ preventScroll: true });
          }
        });
    } catch {}
  }, [setHome]);
  function change(q: string, a: string) {
    setSearch(q);
    setAisle(a);
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (a !== aisles[0]) params.set("aisle", a);
    const url = params.size ? "/?" + params : "/";
    history.replaceState(null, "", url);
    setHome(url);
  }
  const matches = products.filter((p) =>
    [p.name, p.source, p.aisle]
      .join(" ")
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  function showing(a: string) {
    return matches.filter(
      (p) =>
        a === aisles[0] ||
        p.aisle === a ||
        (a === "Deals" && p.was) ||
        (a === "Pinned" && pins.includes(p.slug)),
    );
  }
  const results = aisles.map((a) => ({ a, items: showing(a) }));
  const count = results.find((r) => r.a === aisle)?.items.length ?? 0;
  return (
    <>
      <PageHeader
        className={s.heading}
        size="hero"
        heading="market"
        actions={
          <div className={s.search}>
            <Icon name="search" size={22} />
            <TextField
              ref={input}
              className={s.input}
              type="search"
              placeholder="search"
              aria-label="Search groceries"
              value={search}
              readOnly={!!destination}
              maxLength={80}
              onChange={(e) => change(e.currentTarget.value, aisle)}
            />
          </div>
        }
      />
      <MarketBoard
        open={open}
        leaving={!!destination}
        finish={() => {
          if (destination) router.push(destination);
        }}
      />
      <section aria-label="Shop groceries" inert={!!destination}>
        <Pivot value={aisle} onValueChange={(a) => change(search, a)}>
          <PivotList variant="display" aria-label="Aisles">
            {aisles.map((a) => (
              <PivotTrigger key={a} value={a} aria-label={a}>
                {a === aisles[0] ? "all" : a.toLowerCase()}
              </PivotTrigger>
            ))}
          </PivotList>
          <div role="status" className={s.sr}>
            {count} {count === 1 ? "product" : "products"} in {aisle}
          </div>
          {results.map(({ a, items }) => (
            <PivotPanel key={a} value={a} className={s.panel}>
              {items.length ? (
                <TileCollection
                  appear={entering && a === aisle}
                  interval={6}
                  retainSpace
                  show={a !== aisle || !destination}
                  direction={destination ? "forward" : "backward"}
                  items={items.map((p) => ({
                    id: p.slug,
                    content: <ProductTile product={p} open={open} />,
                  }))}
                />
              ) : (
                <EmptyState
                  headingLevel={2}
                  title={
                    a === "Pinned" && !pins.length
                      ? "Nothing pinned yet"
                      : "No groceries found"
                  }
                  description={
                    a === "Pinned" && !pins.length
                      ? "Open a product and choose Pin to market."
                      : "Try another search or browse all aisles."
                  }
                  actions={
                    <Button
                      variant="accent"
                      onClick={() => {
                        change("", aisles[0]);
                        input.current?.focus();
                      }}
                    >
                      Show all groceries
                    </Button>
                  }
                />
              )}
            </PivotPanel>
          ))}
        </Pivot>
      </section>
    </>
  );
}
