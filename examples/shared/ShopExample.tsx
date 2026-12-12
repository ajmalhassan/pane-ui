"use client";

import { useId, useEffect, useRef, useState } from "react";
import {
  PageHeader,
  Stack,
  Text,
  Reflow,
  ViewTransition,
  Button,
  Dialog,
  EmptyState,
  Field,
  TileCollection,
  ContentTile,
  BoardButton,
  QuantityStepper,
  Select,
  Theme,
} from "@pane-ui/react";
import s from "./Shop.module.css";

const products = [
  {
    id: "lamp",
    title: "Arc Lamp",
    category: "Lighting",
    price: 5800,
    detail: "Ochre · powder-coated steel",
  },
  {
    id: "tray",
    title: "Pebble Tray",
    category: "Storage",
    price: 1800,
    detail: "Lilac · glazed stoneware",
  },
  {
    id: "book",
    title: "Daily Grid",
    category: "Paper",
    price: 1200,
    detail: "Cobalt · 80 grid pages",
  },
  {
    id: "cup",
    title: "Loop Cup",
    category: "Storage",
    price: 2400,
    detail: "Terracotta · matte ceramic",
  },
] as const;

type Product = (typeof products)[number];
type Cart = Partial<Record<Product["id"], number>>;

const maxQuantity = 9;
const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

function formatPrice(cents: number) {
  return money.format(cents / 100);
}

function itemsIn(cart: Cart) {
  return products.flatMap((product) => {
    const quantity = cart[product.id];
    return quantity ? [{ product, quantity }] : [];
  });
}

function subtotal(items: ReturnType<typeof itemsIn>) {
  return items.reduce(
    (sum, { product, quantity }) => sum + product.price * quantity,
    0,
  );
}

function Illustration({ id }: { id: Product["id"] }) {
  return (
    <svg
      className={s.art}
      data-product={id}
      viewBox="0 0 260 210"
      aria-hidden="true"
    >
      {id === "lamp" && (
        <>
          <path d="M0 163h260v47H0Z" fill="#bd793a" />
          <path d="M47 172h179l-22 12H38Z" fill="#a76438" />
          <path
            d="M70 170c0-9 17-16 47-16s48 7 48 16-18 16-48 16-47-7-47-16Z"
            fill="#594025"
          />
          <ellipse cx="117" cy="162" rx="47" ry="14" fill="#eeb956" />
          <path
            d="M116 157V72a37 37 0 0 1 37-37h9"
            fill="none"
            stroke="#594025"
            strokeWidth="11"
          />
          <path
            d="M113 155V71a37 37 0 0 1 37-37h15"
            fill="none"
            stroke="#ffcb64"
            strokeWidth="6"
          />
          <path
            d="M129 86c0-29 20-50 46-50s46 21 46 50Z"
            fill="#eaae48"
            stroke="#594025"
            strokeWidth="3"
          />
          <path
            d="M141 75c5-19 18-31 35-33"
            fill="none"
            stroke="#ffe49c"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <ellipse
            cx="175"
            cy="86"
            rx="46"
            ry="9"
            fill="#ffec9f"
            stroke="#594025"
            strokeWidth="3"
          />
          <path
            d="M155 107l-9 16m29-14v18m20-20 9 16"
            stroke="#f8d78f"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </>
      )}
      {id === "tray" && (
        <>
          <path
            d="M0 31h260M0 62h260M0 93h260M0 124h260M0 155h260M0 186h260M38 0v210m46-210v210m46-210v210m46-210v210m46-210v210"
            stroke="#9c88ad"
            strokeWidth="1"
          />
          <path
            d="M38 113c-1-30 39-58 97-59 61-2 101 29 95 69-5 28-43 47-93 48-57 1-98-22-99-58Z"
            fill="#80698f"
          />
          <path
            d="M31 103c-1-30 40-57 99-58 60-2 102 22 99 58-3 31-47 52-101 51-56-1-96-20-97-51Z"
            fill="#5a3f78"
          />
          <path
            d="M31 96c-1-30 40-57 99-58 60-2 102 22 99 58-3 31-47 52-101 51-56-1-96-20-97-51Z"
            fill="#cda9ee"
            stroke="#5a3f78"
            strokeWidth="3"
          />
          <path
            d="M47 98c2-24 37-45 84-46 50-1 82 19 82 44-1 24-43 39-84 39-46 0-82-17-82-37Z"
            fill="#ab80d6"
            stroke="#9470b7"
            strokeWidth="2"
          />
          <path
            d="m95 93 20-9 14 8m-11 11 20-10 14 10m-6 9 15-7 11 8"
            fill="none"
            stroke="#f9d4a9"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </>
      )}
      {id === "book" && (
        <>
          <path
            d="m-59 183 291-205 32 45L-27 231Zm107 70L319 62l17 24L65 277Z"
            fill="#bedceb"
          />
          <path d="m68 37 152 39-37 115-152-39Z" fill="#537297" />
          <path
            d="m65 32 149 42-36 108-149-42Z"
            fill="#f1e2b8"
            stroke="#24346c"
            strokeWidth="3"
          />
          <path
            d="m65 25 149 42-36 108-149-42Z"
            fill="#344ca5"
            stroke="#24346c"
            strokeWidth="3"
          />
          <path d="m75 29-35 108" stroke="#96b6f1" strokeWidth="2" />
          <path d="m105 65 67 18-15 51-67-18Z" fill="#ebcf83" />
          <path
            d="m102 78 65 18m-69-6 66 18m-70-6 66 18m-40-50-15 49m28-46-15 50m28-46-15 50m28-47-15 50"
            stroke="#807270"
            strokeWidth="1"
          />
          <path d="m179 172 35-104" stroke="#24346c" strokeWidth="3" />
        </>
      )}
      {id === "cup" && (
        <>
          <path d="M0 138h260v72H0Z" fill="#d98b75" />
          <ellipse cx="132" cy="177" rx="83" ry="14" fill="#c57867" />
          <path
            d="M170 91h24a22 22 0 0 1 0 44h-25v-11h25a11 11 0 0 0 0-22h-24Z"
            fill="#ac5844"
            stroke="#723e34"
            strokeWidth="3"
          />
          <path
            d="m81 89 10 70q2 17 47 17t46-17l9-70Z"
            fill="#bd604c"
            stroke="#723e34"
            strokeWidth="3"
          />
          <path
            d="m99 115 5 38m9-38 4 42m13-40 2 42m14-42-1 42m16-45-4 43m18-46-5 41"
            stroke="#e99574"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <ellipse
            cx="137"
            cy="89"
            rx="56"
            ry="15"
            fill="#713b37"
            stroke="#f79674"
            strokeWidth="5"
          />
          <path d="m101 89-15-53 3-14 10 10 18 66" fill="#edc966" />
          <path d="m139 100 7-69 8-10 5 12-5 66" fill="#89a283" />
          <path d="m165 96 21-52 12-8 2 14-18 44" fill="#edc8b6" />
        </>
      )}
    </svg>
  );
}

export function ShopExample() {
  const [category, setCategory] = useState("All products");
  const [cart, setCart] = useState<Cart>({});
  const [detail, setDetail] = useState<Product>(products[0]);
  const [showDetail, setShowDetail] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [receipt, setReceipt] = useState<Cart | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const totalId = useId();
  const cartButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const receiptTitle = useRef<HTMLSpanElement>(null);
  const currentItems = itemsIn(cart);
  const quantity = currentItems.reduce((sum, item) => sum + item.quantity, 0);
  const visible = products.filter(
    (product) => category === "All products" || category === product.category,
  );
  const displayedItems = receipt ? itemsIn(receipt) : currentItems;

  useEffect(() => {
    if (receipt) receiptTitle.current?.focus();
  }, [receipt]);

  function changeQuantity(product: Product, amount: number) {
    const next = Math.max(0, Math.min(maxQuantity, amount));
    setCart((previous) => ({ ...previous, [product.id]: next }));
    setAnnouncement(
      next
        ? `${product.title}: ${next} in cart.`
        : `${product.title} removed from cart.`,
    );
  }

  function order() {
    if (!quantity) return;
    setReceipt(cart);
    setCart({});
    setAnnouncement("");
  }

  function reset() {
    setCategory("All products");
    setAnnouncement("");
    setOpen(false);
  }

  return (
    <Theme className={s.frame} mode="dark" accent="orange">
      <Stack inset gap="normal" className={s.store}>
        <PageHeader
          level={2}
          context="Desk goods"
          heading="counterform"
          size="hero"
          className={s.header}
          actions={
            <Field className={s.category} label="Category">
              <Select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                {["All products", "Lighting", "Storage", "Paper"].map(
                  (option) => (
                    <option key={option}>{option}</option>
                  ),
                )}
              </Select>
            </Field>
          }
        />
        <p className={s.announcement} role="status">
          {announcement}
        </p>
        <Reflow className={s.inventory}>
          <TileCollection
            appear
            className={s.grid}
            role="group"
            aria-label="Products and cart"
            items={[
              {
                id: "cart",
                wide: true,
                content: (
                  <BoardButton
                    data-reflow="cart"
                    ref={cartButton}
                    className={s.cartButton}
                    aria-haspopup="dialog"
                    label={`Cart (${quantity})`}
                    updateKey={quantity}
                    aria-describedby={totalId}
                    onClick={() => {
                      setReceipt(null);
                      setOpen(true);
                    }}
                  >
                    <span className={s.summary}>
                      <span id={totalId}>
                        {formatPrice(subtotal(currentItems))}
                      </span>
                      <span>
                        {quantity
                          ? currentItems
                              .map(
                                ({ product, quantity }) =>
                                  quantity + " × " + product.title,
                              )
                              .join(" · ")
                          : "Your cart is empty"}
                      </span>
                    </span>
                  </BoardButton>
                ),
              },
              ...visible.map((product) => ({
                id: product.id,
                content: (
                  <ContentTile
                    data-product={product.id}
                    data-reflow={product.id}
                    className={s.product}
                    action={
                      <QuantityStepper
                        value={cart[product.id] ?? 0}
                        max={maxQuantity}
                        labels={{ add: `Add ${product.title} to cart` }}
                        label={product.title}
                        onValueChange={(n) => changeQuantity(product, n)}
                      />
                    }
                  >
                    <BoardButton
                      label={product.title}
                      context={formatPrice(product.price)}
                      aria-haspopup="dialog"
                      aria-label={
                        product.title + ", " + formatPrice(product.price)
                      }
                      onClick={(e) => {
                        opener.current = e.currentTarget;
                        setDetail(product);
                        setShowDetail(true);
                      }}
                    >
                      <Illustration id={product.id} />
                    </BoardButton>
                  </ContentTile>
                ),
              })),
            ]}
          />
          <Text as="p" variant="caption" className={s.local} data-reflow="note">
            Demo shop. Cart contents reset when you reload.
          </Text>
        </Reflow>
      </Stack>
      <Dialog
        className={s.dialog}
        open={showDetail}
        onOpenChange={setShowDetail}
        finalFocusRef={opener}
        title={detail.title}
        description={detail.detail}
      >
        <Stack>
          <Illustration id={detail.id} />
          <div className={s.adjust}>
            <Text variant="title">{formatPrice(detail.price)}</Text>
            <QuantityStepper
              label={detail.title}
              value={cart[detail.id] ?? 0}
              max={maxQuantity}
              addText="Add to cart"
              onValueChange={(n) => changeQuantity(detail, n)}
            />
          </div>
          <Button onClick={() => setShowDetail(false)}>
            Continue shopping
          </Button>
        </Stack>
      </Dialog>
      <Dialog
        className={s.dialog}
        open={open}
        onOpenChange={setOpen}
        title={
          receipt ? (
            <span ref={receiptTitle} tabIndex={-1}>
              Demo order confirmed
            </span>
          ) : (
            "Your cart"
          )
        }
        description={
          receipt
            ? "This is a simulated receipt. Nothing was charged or shipped."
            : "Simulated checkout. No payment or personal information required."
        }
        initialFocusRef={closeButton}
        finalFocusRef={cartButton}
      >
        <ViewTransition
          viewKey={receipt ? "receipt" : "cart"}
          direction="forward"
        >
          {!receipt && (
            <Button
              className={s.close}
              ref={closeButton}
              onClick={() => setOpen(false)}
            >
              Continue shopping
            </Button>
          )}
          <Reflow>
            {displayedItems.length ? (
              <>
                <ul
                  role="list"
                  className={s.cartItems}
                  aria-label={receipt ? "Receipt items" : "Cart items"}
                >
                  {displayedItems.map(({ product, quantity: count }) => (
                    <li key={product.id} data-reflow={product.id}>
                      <div>
                        <Text>{product.title}</Text>
                        <Text as="p" variant="caption">
                          {count} × {formatPrice(product.price)}
                        </Text>
                      </div>
                      {!receipt && (
                        <div className={s.adjust}>
                          <QuantityStepper
                            label={product.title}
                            min={1}
                            max={maxQuantity}
                            value={count}
                            onValueChange={(n) => changeQuantity(product, n)}
                          />
                          <Button
                            variant="subtle"
                            aria-label={`Remove ${product.title}`}
                            onClick={() => {
                              changeQuantity(product, 0);
                              closeButton.current?.focus();
                            }}
                          >
                            Remove
                          </Button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
                <div data-reflow="checkout">
                  <p className={s.subtotal} role="status">
                    <span>{receipt ? "Order total" : "Subtotal"}</span>{" "}
                    <strong>{formatPrice(subtotal(displayedItems))}</strong>
                  </p>
                  <Button variant="accent" onClick={receipt ? reset : order}>
                    {receipt ? "Start over" : "Place demo order"}
                  </Button>
                </div>
              </>
            ) : (
              <EmptyState
                title="Your cart is empty"
                description="Add an item from the shop to start your cart."
              />
            )}
          </Reflow>
        </ViewTransition>
      </Dialog>
    </Theme>
  );
}
