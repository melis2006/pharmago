import { Link } from "@tanstack/react-router";
import {
  AlertCircle,
  Ambulance,
  CheckCircle2,
  Copy,
  LocateFixed,
  MapPin,
  Minus,
  Phone,
  Plus,
  Stethoscope,
} from "lucide-react";
import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { defaultAddress, formatAddress } from "@/lib/address";
import { CONDITIONS } from "@/lib/data";
import { useMyLocation } from "@/lib/location";
import {
  createUrgentRequest,
  matchMedicines,
  findCatalogueMedicine,
  MAX_QUANTITY,
  URGENT_MAX_LENGTH,
  validateUrgentOrder,
  type UrgentOrderErrors,
  type UrgentOrderInput,
} from "@/lib/requests";
import { useStore } from "@/lib/store";

// 103 is the real ambulance number in Uzbekistan, so this is the one place the app dials (tel:).
export const AMBULANCE_NUMBER = "103";

export function CallAmbulance() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex min-h-32 w-full items-center justify-center gap-4 rounded-3xl bg-destructive p-6 text-3xl font-bold text-destructive-foreground shadow-xl hover:bg-destructive/90"
      >
        <Ambulance className="h-14 w-14 shrink-0" aria-hidden /> Call ambulance
      </button>
      <div className="mt-4 rounded-3xl border-2 border-destructive bg-card p-5 text-center">
        <p className="text-xl font-semibold">Ambulance number</p>
        <p className="text-7xl font-extrabold tracking-wider text-destructive">
          {AMBULANCE_NUMBER}
        </p>
        <p className="mt-1 text-lg">On a computer? Call 103 from your phone.</p>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-2xl">Call the ambulance?</DialogTitle>
            <DialogDescription className="text-lg text-foreground">
              This will call the real ambulance service — 103. Only use it in a real emergency.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <Button size="xl" variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button size="xl" variant="destructive" asChild>
              <a href={`tel:${AMBULANCE_NUMBER}`} onClick={() => setOpen(false)}>
                <Phone aria-hidden /> Yes, call 103
              </a>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function InfoRow({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-1 text-primary">{icon}</span>
      <div className="min-w-0 flex-1">
        <h3 className="text-lg font-bold">{title}</h3>
        <div className="text-lg">{children}</div>
      </div>
    </div>
  );
}

const hintLink = "font-semibold text-primary underline";

// What to say on the phone: address, health conditions (only with consent) and live location.
export function OperatorInfo() {
  const { user, addresses } = useStore();
  const address = defaultAddress(addresses);
  const conditions = user?.healthConsent
    ? CONDITIONS.filter((c) => user.conditions.includes(c.id)).map((c) => c.label)
    : [];
  const { state, find } = useMyLocation();
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Location copied");
    } catch {
      toast.error("Copy didn't work. Please read the numbers aloud.");
    }
  };
  return (
    <section className="card-soft grid gap-5 p-5 text-left">
      <div>
        <h2 className="text-2xl font-bold">What to tell the operator</h2>
        <p className="mt-1 text-xl font-semibold">
          Stay calm. Say your address first, then what happened.
        </p>
      </div>
      <InfoRow icon={<MapPin className="h-6 w-6" aria-hidden />} title="Your address">
        {address ? (
          <p className="text-xl font-semibold">{formatAddress(address)}</p>
        ) : user ? (
          <p>
            No address saved.{" "}
            <Link to="/profile" className={hintLink}>
              Add it in your Profile
            </Link>
          </p>
        ) : (
          <p>
            <Link to="/login" className={hintLink}>
              Log in
            </Link>{" "}
            to see your address and health conditions here.
          </p>
        )}
      </InfoRow>
      {user && (
        <InfoRow icon={<Stethoscope className="h-6 w-6" aria-hidden />} title="Health conditions">
          {conditions.length > 0 ? (
            <p className="text-xl font-semibold">{conditions.join(", ")}</p>
          ) : (
            <p>
              None saved.{" "}
              <Link to="/profile" className={hintLink}>
                Add them in your Profile
              </Link>
            </p>
          )}
        </InfoRow>
      )}
      <InfoRow icon={<LocateFixed className="h-6 w-6" aria-hidden />} title="Your location">
        {state.status === "found" ? (
          <div className="grid gap-3">
            <p className="text-2xl font-bold tabular-nums">{state.coords}</p>
            <p>Accuracy: {state.accuracy}</p>
            <Button
              size="lg"
              variant="outline"
              className="w-full sm:w-fit"
              onClick={() => copy(state.coords)}
            >
              <Copy aria-hidden /> Copy
            </Button>
          </div>
        ) : (
          <div className="grid gap-3">
            {state.status === "error" && (
              <p role="alert" className="font-semibold text-destructive">
                {state.message}
              </p>
            )}
            <Button
              size="lg"
              variant="outline"
              className="w-full sm:w-fit"
              disabled={state.status === "finding"}
              onClick={find}
            >
              <LocateFixed aria-hidden />
              {state.status === "finding" ? "Finding your location…" : "Show my location"}
            </Button>
          </div>
        )}
        <p className="mt-2 text-base text-muted-foreground">
          Shown on this screen only. It is not saved or sent anywhere.
        </p>
      </InfoRow>
    </section>
  );
}

const fieldCls =
  "w-full rounded-xl border-2 bg-card px-4 text-lg outline-none focus:border-primary aria-[invalid=true]:border-destructive";

function Field({
  id,
  label,
  required,
  error,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="text-lg font-semibold">
        {label}{" "}
        <span className={required ? "text-destructive" : "font-normal text-muted-foreground"}>
          {required ? "(required)" : "(optional)"}
        </span>
      </label>
      {children}
      {error && (
        <p
          id={`${id}-error`}
          className="flex items-start gap-2 text-lg font-semibold text-destructive"
        >
          <AlertCircle className="mt-1 h-5 w-5 shrink-0" aria-hidden />
          {error}
        </p>
      )}
    </div>
  );
}

const ORDER: (keyof UrgentOrderInput)[] = ["name", "phone", "medicine", "quantity", "address"];

// Urgent phone order: saved as a request with status "New"; an operator calls back (demo).
export function UrgentOrderForm({ onClose }: { onClose: () => void }) {
  const { user, addresses, set } = useStore();
  const id = useId();
  const home = defaultAddress(addresses);
  const [v, setV] = useState<UrgentOrderInput>({
    name: user?.name ?? "",
    phone: user?.phone ?? "+998 ",
    medicine: "",
    quantity: "1",
    address: home ? formatAddress(home) : "",
    note: "",
  });
  const [errors, setErrors] = useState<UrgentOrderErrors>({});
  const [tried, setTried] = useState(false);
  const [sent, setSent] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const change = (key: keyof UrgentOrderInput, value: string) => {
    const next = { ...v, [key]: value };
    setV(next);
    if (tried) setErrors(validateUrgentOrder(next));
  };
  const qty = Number(v.quantity) || 0;
  const suggestions = findCatalogueMedicine(v.medicine) ? [] : matchMedicines(v.medicine);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const found = validateUrgentOrder(v);
    setTried(true);
    setErrors(found);
    const first = ORDER.find((k) => found[k]) ?? (found.note ? "note" : undefined);
    if (first) {
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    const request = createUrgentRequest(v);
    set((s) => ({ requests: [request, ...s.requests] }));
    setSent(true);
  };

  if (sent)
    return (
      <div role="status" className="card-soft grid gap-3 p-6 text-center">
        <CheckCircle2 className="mx-auto h-16 w-16 text-primary" aria-hidden />
        <p className="text-2xl font-bold">
          Request sent. An operator will call you back within 5 minutes.
        </p>
        <p className="text-lg text-muted-foreground">(demo — no real call is made)</p>
        <Button size="xl" onClick={onClose}>
          Done
        </Button>
      </div>
    );

  const attrs = (key: keyof UrgentOrderInput) => ({
    id: `${id}-${key}`,
    name: key,
    value: v[key],
    maxLength: URGENT_MAX_LENGTH[key],
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": errors[key] ? `${id}-${key}-error` : undefined,
    className: `${fieldCls} h-14 ${errors[key] ? "border-destructive" : "border-input"}`,
    onChange: (e: { target: { value: string } }) => change(key, e.target.value),
  });

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={submit}
      aria-label="Urgent phone order"
      className="card-soft grid gap-4 p-5 text-left"
    >
      <h2 className="text-2xl font-bold">Urgent phone order</h2>
      <p className="text-lg">Tell us what you need. An operator will call you back to confirm.</p>
      <Field id={`${id}-name`} label="Your name" required error={errors.name}>
        <input {...attrs("name")} autoComplete="name" aria-required />
      </Field>
      <Field id={`${id}-phone`} label="Phone number" required error={errors.phone}>
        <input {...attrs("phone")} type="tel" autoComplete="tel" aria-required />
      </Field>
      <Field id={`${id}-medicine`} label="Medicine" required error={errors.medicine}>
        <input
          {...attrs("medicine")}
          autoComplete="off"
          placeholder="Search our medicines or type a name"
          aria-required
        />
        {suggestions.length > 0 && (
          <ul aria-label="Matching medicines" className="grid gap-2">
            {suggestions.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => change("medicine", m.name)}
                  className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border-2 border-input bg-card px-4 py-2 text-left text-lg hover:bg-secondary"
                >
                  <span className="font-semibold">{m.name}</span>
                  <span className="text-muted-foreground">{m.symptoms[0]}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Field>
      <Field id={`${id}-quantity`} label="How many packs" required error={errors.quantity}>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="icon"
            variant="outline"
            aria-label="One pack less"
            disabled={qty <= 1}
            onClick={() => change("quantity", String(Math.max(1, qty - 1)))}
          >
            <Minus aria-hidden />
          </Button>
          <input
            {...attrs("quantity")}
            inputMode="numeric"
            className={`${attrs("quantity").className} max-w-28 text-center`}
            aria-required
          />
          <Button
            type="button"
            size="icon"
            variant="outline"
            aria-label="One pack more"
            disabled={qty >= MAX_QUANTITY}
            onClick={() => change("quantity", String(Math.min(MAX_QUANTITY, qty + 1)))}
          >
            <Plus aria-hidden />
          </Button>
        </div>
      </Field>
      <Field id={`${id}-address`} label="Delivery address" required error={errors.address}>
        <textarea
          {...attrs("address")}
          rows={2}
          className={`${fieldCls} py-3 ${errors.address ? "border-destructive" : "border-input"}`}
          aria-required
        />
      </Field>
      <Field id={`${id}-note`} label="Note for the operator" error={errors.note}>
        <textarea
          {...attrs("note")}
          rows={2}
          placeholder="For example: I need it tonight"
          className={`${fieldCls} py-3 ${errors.note ? "border-destructive" : "border-input"}`}
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Button size="xl" variant="destructive" type="submit">
          Send request
        </Button>
        <Button size="xl" variant="secondary" type="button" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
