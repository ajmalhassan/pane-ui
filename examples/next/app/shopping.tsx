"use client";
import {
  ButtonLink,
  Button,
  Stack,
  PageHeader,
  Text,
  List,
  ListItem,
  SectionHeader,
  Reflow,
  MessageBanner,
} from "@pane-ui/react";
import Link from "next/link";
import {
  bySlug,
  money,
  amount,
  delivery,
  itemCount,
  type Product,
  type Line,
  type WindowId,
} from "./market";
import { Back, Icon, Adjust, Screen, Waiting, Blank, useStore } from "./store";
import s from "./market.module.css";

export function ProductDetail({ product: p }: { product: Product }) {
  const { home, cart, pins, togglePin, ready } = useStore();
  const pinned = pins.includes(p.slug);
  const n = cart.find((l) => l.slug === p.slug)?.qty || 0;
  return (
    <Stack width="app" gap="loose">
      <Back href={home} label="Back to groceries" />
      <div className={s.detail}>
        <img
          className={s.cover}
          style={{ backgroundColor: p.color }}
          alt=""
          src={"/" + p.slug + ".svg"}
        />
        <Stack gap="normal">
          <PageHeader
            context={p.aisle}
            heading={p.name}
            description={p.source}
          />
          <div className={s.price} data-sale={!!p.was}>
            <Text variant="title">{money(p.price)}</Text>{" "}
            {p.was && <del>{money(p.was)}</del>}{" "}
            <Text variant="caption" className={s.muted}>
              {" "}
              / {p.unit}
            </Text>
          </div>
          <Text as="p" variant="lead">
            {p.description}
          </Text>
          {p.slug === "sourdough" && (
            <Text variant="caption" className={s.muted}>
              Small batch · We’ll confirm availability at checkout.
            </Text>
          )}
          <div className={s.row}>
            <Adjust slug={p.slug} large />
            <Button
              disabled={!ready}
              aria-pressed={pinned}
              onClick={() => togglePin(p.slug)}
            >
              {pinned ? "Unpin from market" : "Pin to market"}
            </Button>
            {n > 0 && (
              <Link className={s.link} href="/cart">
                View cart · {money(amount(cart))} <Icon name="arrow" />
              </Link>
            )}
          </div>
          {n === 12 && <Text variant="caption">Limit of 12 per product</Text>}
        </Stack>
      </div>
    </Stack>
  );
}
export function Totals({
  lines,
  slot,
  total,
}: {
  lines: Line[];
  slot?: WindowId;
  total?: number;
}) {
  const sub = amount(lines);
  const fee = slot ? delivery(slot).fee : 0;
  return (
    <Stack>
      <div className={s.between}>
        Subtotal ({itemCount(lines)}) <span>{money(sub)}</span>
      </div>
      {slot ? (
        <div className={s.between}>
          Delivery <span>{fee ? money(fee) : "Free"}</span>
        </div>
      ) : (
        <Text as="p" variant="caption" className={s.muted}>
          Choose delivery at checkout. Free with a flexible window.
        </Text>
      )}
      {slot && (
        <div className={s.between}>
          <strong>Total</strong>
          <strong>{money(total ?? sub + fee)}</strong>
        </div>
      )}
    </Stack>
  );
}
export function Rows({
  lines,
  edit = false,
}: {
  lines: Line[];
  edit?: boolean;
}) {
  return (
    <Reflow>
      <List density="compact" aria-label="Groceries">
        {lines.map(({ slug, qty }) => {
          const p = bySlug(slug)!;
          return (
            <ListItem
              key={slug}
              data-reflow={slug}
              className={s.item}
              title={p.name}
              description={
                edit
                  ? money(p.price) + " / " + p.unit
                  : qty + " × " + money(p.price)
              }
              meta={money(qty * p.price)}
              leading={
                <img
                  alt=""
                  src={"/" + slug + ".svg"}
                  width="62"
                  height="56"
                  style={{ background: p.color }}
                />
              }
              actions={edit ? <Adjust slug={slug} row /> : undefined}
            />
          );
        })}
      </List>
    </Reflow>
  );
}
export function Cart() {
  const { cart, home, ready } = useStore();
  return (
    <Screen title="Your cart" back={home} label="Keep shopping">
      {!ready ? (
        <Waiting />
      ) : !cart.length ? (
        <Blank
          title="Your cart is empty"
          description="Add something fresh from the market."
        />
      ) : (
        <div className={s.split}>
          <Rows lines={cart} edit />
          <Stack className={s.summary}>
            <SectionHeader>Order summary</SectionHeader>
            <Totals lines={cart} />
            <ButtonLink variant="accent" as={Link} href="/checkout">
              Checkout <Icon name="arrow" />
            </ButtonLink>
          </Stack>
        </div>
      )}
    </Screen>
  );
}
const date = (time: number) =>
  new Date(time).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
export function Orders({ id }: { id?: string }) {
  const { orders, ready } = useStore();
  const order = orders.find((o) => o.id === id);
  return (
    <Screen
      title={id ? "Order details" : "Orders"}
      back={id ? "/orders" : "/"}
      label={id ? "All orders" : "Shop groceries"}
    >
      {!ready ? (
        <Waiting />
      ) : id ? (
        order ? (
          <Stack gap="loose">
            <MessageBanner tone="success" heading="Order confirmed">
              This is a demo. No charge or delivery will be made.
            </MessageBanner>
            <div className={s.split}>
              <Stack>
                <SectionHeader>Order #{order.id.slice(0, 8)}</SectionHeader>
                <Text>{date(order.time)}</Text>
                <Rows lines={order.lines} />
              </Stack>
              <Stack className={s.summary}>
                <SectionHeader>Delivery</SectionHeader>
                <Text>{delivery(order.window).label}</Text>
                <Totals
                  lines={order.lines}
                  slot={order.window}
                  total={order.total}
                />
                <ButtonLink variant="accent" as={Link} href="/">
                  Keep shopping <Icon name="arrow" />
                </ButtonLink>
              </Stack>
            </div>
          </Stack>
        ) : (
          <Blank
            title="Order unavailable"
            description="This receipt isn’t saved in this browser."
          />
        )
      ) : !orders.length ? (
        <Blank
          title="No orders yet"
          description="Your demo orders will appear here on this browser."
        />
      ) : (
        <Stack>
          <Text className={s.muted}>
            Up to 30 recent demo orders, saved on this browser.
          </Text>
          <List aria-label="Previous orders" animate>
            {orders.map((o) => (
              <ListItem
                key={o.id}
                action={{ type: "link", as: Link, href: "/orders/" + o.id }}
                title={"Order #" + o.id.slice(0, 8)}
                description={
                  date(o.time) +
                  " · " +
                  itemCount(o.lines) +
                  (itemCount(o.lines) === 1 ? " item" : " items")
                }
                meta={money(o.total)}
              />
            ))}
          </List>
        </Stack>
      )}
    </Screen>
  );
}
