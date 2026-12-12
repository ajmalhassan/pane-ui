"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import {
  Button,
  Text,
  Field,
  TextField,
  Stack,
  SectionHeader,
  RadioGroup,
  MessageBanner,
} from "@pane-ui/react";
import { place } from "../place";
import {
  amount,
  delivery,
  money,
  windows,
  bySlug,
  type WindowId,
} from "../market";
import { Blank, Screen, Waiting, useStore } from "../store";
import { Rows, Totals } from "../shopping";
import s from "../market.module.css";

type Fields = {
  name: string;
  street: string;
  zip: string;
  window: WindowId | "";
};
export function Checkout() {
  const { cart, orders, save, ready } = useStore();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    watch,
    control,
    setError,
  } = useForm<Fields>({ defaultValues: { window: "" } });
  const router = useRouter();
  const [problems, setProblems] = useState<
    { slug: string; available: number }[]
  >([]);
  const [failure, setFailure] = useState("");
  const [done, setDone] = useState(false);
  const notice = useRef<HTMLDivElement>(null);
  const submit = useRef<HTMLButtonElement>(null);
  const slot = watch("window") || undefined;
  async function send(fields: Fields) {
    if (isSubmitting || done || problems.length) return;
    setFailure("");
    try {
      const result = await place(fields, cart);
      if (result.status === "invalid") {
        Object.entries(result.errors).forEach(([field, msg], i) =>
          setError(
            field as keyof Fields,
            { type: "server", message: msg[0] },
            { shouldFocus: i === 0 },
          ),
        );
        return;
      }
      if (result.status === "ok") {
        setDone(true);
        save({ cart: [], orders: [result.order, ...orders].slice(0, 30) });
        router.replace("/orders/" + result.order.id);
        return;
      }
      if (result.status === "stock") setProblems(result.problems);
      else
        setFailure(
          "Your cart changed. Return to the cart and review your groceries.",
        );
    } catch {
      setFailure("Couldn’t reach the store. Your cart is safe. Try again.");
    }
    requestAnimationFrame(() => notice.current?.focus());
  }
  function fix() {
    save({
      cart: cart.map((l) => ({
        ...l,
        qty: Math.min(
          l.qty,
          problems.find((p) => p.slug === l.slug)?.available ?? l.qty,
        ),
      })),
      orders,
    });
    setProblems([]);
    requestAnimationFrame(() => submit.current?.focus());
  }
  return (
    <Screen title="Checkout" back="/cart" label="Edit cart">
      {!ready || done ? (
        <Waiting />
      ) : !cart.length ? (
        <Blank
          title="Your cart is empty"
          description="Shop the market to start an order."
        />
      ) : (
        <form noValidate onSubmit={handleSubmit(send)} className={s.split}>
          <Stack gap="loose">
            <Stack>
              <SectionHeader>Delivery address</SectionHeader>
              <Text variant="caption" className={s.muted}>
                Portland, OR · Demo only. Use a sample address like 18 Plum St,
                97205. We don’t save your details.
              </Text>
              <Field required label="Name" error={errors.name?.message}>
                <TextField
                  autoComplete="off"
                  maxLength={60}
                  {...register("name", { required: "Enter a name." })}
                />
              </Field>
              <Field
                required
                label="Street address"
                error={errors.street?.message}
              >
                <TextField
                  autoComplete="off"
                  maxLength={120}
                  {...register("street", {
                    required: "Enter a street address.",
                  })}
                />
              </Field>
              <Field required label="ZIP code" error={errors.zip?.message}>
                <TextField
                  autoComplete="off"
                  inputMode="numeric"
                  maxLength={5}
                  {...register("zip", {
                    required: "Enter a ZIP code.",
                    pattern: { value: /^\d{5}$/, message: "Use five digits." },
                  })}
                />
              </Field>
            </Stack>
            <Controller
              control={control}
              name="window"
              rules={{ required: "Choose a delivery window." }}
              render={({ field }) => (
                <RadioGroup
                  name={field.name}
                  inputRef={field.ref}
                  onBlur={field.onBlur}
                  value={field.value}
                  onValueChange={field.onChange}
                  required
                  error={errors.window?.message}
                  label="Delivery window"
                  options={windows.map((w) => ({
                    value: w.value,
                    label: w.label + " · " + (w.fee ? money(w.fee) : "Free"),
                  }))}
                />
              )}
            />
          </Stack>
          <Stack className={s.summary}>
            <SectionHeader>Order summary</SectionHeader>
            <Rows lines={cart} />
            <Totals lines={cart} slot={slot} />
            {!!problems.length && (
              <MessageBanner
                tone="warning"
                ref={notice}
                tabIndex={-1}
                announcement="assertive"
                heading="Stock changed"
                actions={
                  <Button variant="accent" onClick={fix}>
                    Update quantities
                  </Button>
                }
              >
                {problems.map((p) => (
                  <div key={p.slug}>
                    {bySlug(p.slug)?.name} · Only {p.available} available
                  </div>
                ))}
                Update your cart, review the new total and submit again.
              </MessageBanner>
            )}
            {failure && (
              <MessageBanner
                ref={notice}
                tabIndex={-1}
                tone="error"
                announcement="assertive"
              >
                {failure}
              </MessageBanner>
            )}
            <Button
              type="submit"
              ref={submit}
              className={s.submit}
              variant="accent"
              disabled={!!problems.length}
              loading={isSubmitting}
            >
              Place demo order
              {slot && " · " + money(amount(cart) + delivery(slot).fee)}
            </Button>
            <Text variant="caption" className={s.muted}>
              No payment or delivery will be made.
            </Text>
          </Stack>
        </form>
      )}
    </Screen>
  );
}
