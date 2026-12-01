import { CheckCircle2, Headphones } from "lucide-react";
import { useId, useRef, useState, type FormEvent } from "react";
import { Field, fieldCls } from "@/components/FormField";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  CALLBACK_MAX_LENGTH,
  createCallbackRequest,
  PREFERRED_TIMES,
  validateCallback,
  type CallbackErrors,
  type CallbackInput,
} from "@/lib/requests";
import { useStore } from "@/lib/store";

// "Call me back": saved as a "callback" request the operator sees in the admin panel (demo).
export function CallbackForm({
  orderId,
  onClose,
}: {
  orderId?: string | undefined;
  onClose: () => void;
}) {
  const { user, set } = useStore();
  const id = useId();
  const [v, setV] = useState<CallbackInput>({
    name: user?.name ?? "",
    phone: user?.phone ?? "+998 ",
    preferredTime: "asap",
    question: "",
  });
  const [errors, setErrors] = useState<CallbackErrors>({});
  const [tried, setTried] = useState(false);
  const [sent, setSent] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const change = <K extends keyof CallbackInput>(key: K, value: CallbackInput[K]) => {
    const next = { ...v, [key]: value };
    setV(next);
    if (tried) setErrors(validateCallback(next));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const found = validateCallback(v);
    setTried(true);
    setErrors(found);
    const first = (["name", "phone", "question"] as const).find((k) => found[k]);
    if (first) {
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    const request = createCallbackRequest(v, { orderId });
    set((s) => ({ requests: [request, ...s.requests] }));
    setSent(true);
  };

  if (sent)
    return (
      <div role="status" className="grid gap-3 text-center">
        <CheckCircle2 className="mx-auto h-16 w-16 text-primary" aria-hidden />
        <p className="text-2xl font-bold">Thanks! An operator will call you back.</p>
        <p className="text-lg text-muted-foreground">(demo — no real call is made)</p>
        <Button size="xl" onClick={onClose}>
          Done
        </Button>
      </div>
    );

  const input = (key: "name" | "phone") => ({
    id: `${id}-${key}`,
    name: key,
    value: v[key],
    maxLength: CALLBACK_MAX_LENGTH[key],
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": errors[key] ? `${id}-${key}-error` : undefined,
    "aria-required": true,
    className: `${fieldCls} h-14 ${errors[key] ? "border-destructive" : "border-input"}`,
    onChange: (e: { target: { value: string } }) => change(key, e.target.value),
  });

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={submit}
      aria-label="Call me back"
      className="grid gap-4 text-left"
    >
      {orderId && (
        <p className="rounded-xl bg-secondary px-4 py-3 text-lg">
          About order <b>{orderId}</b>
        </p>
      )}
      <Field id={`${id}-name`} label="Your name" required error={errors.name}>
        <input {...input("name")} autoComplete="name" />
      </Field>
      <Field id={`${id}-phone`} label="Phone number" required error={errors.phone}>
        <input {...input("phone")} type="tel" autoComplete="tel" />
      </Field>
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-lg font-semibold">When should we call?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {PREFERRED_TIMES.map((t) => {
            const on = v.preferredTime === t.id;
            return (
              <label
                key={t.id}
                className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-2 px-4 text-lg font-semibold ${on ? "border-primary bg-secondary" : "border-input bg-card"}`}
              >
                <input
                  type="radio"
                  name="preferredTime"
                  value={t.id}
                  checked={on}
                  onChange={() => change("preferredTime", t.id)}
                  className="h-6 w-6 shrink-0 accent-[var(--primary)]"
                />
                {t.label}
              </label>
            );
          })}
        </div>
      </fieldset>
      <Field id={`${id}-question`} label="Your question" error={errors.question}>
        <textarea
          id={`${id}-question`}
          name="question"
          rows={3}
          value={v.question}
          maxLength={CALLBACK_MAX_LENGTH.question}
          placeholder="For example: Can I take this with my blood pressure pills?"
          aria-invalid={errors.question ? true : undefined}
          aria-describedby={errors.question ? `${id}-question-error` : undefined}
          onChange={(e) => change("question", e.target.value)}
          className={`${fieldCls} py-3 ${errors.question ? "border-destructive" : "border-input"}`}
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Button size="xl" type="submit">
          Call me back
        </Button>
        <Button size="xl" variant="secondary" type="button" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

// The tracking page's Support button: a "Call me back" form about this order.
export function SupportButton({ orderId, className }: { orderId: string; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="xl" variant="outline" className={className} onClick={() => setOpen(true)}>
        <Headphones /> Support
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl">Call me back</DialogTitle>
          </DialogHeader>
          {open && <CallbackForm orderId={orderId} onClose={() => setOpen(false)} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
