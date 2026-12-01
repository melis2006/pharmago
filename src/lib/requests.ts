// Requests people send to the PharmaGO operator (pure, unit-tested). Saved in this browser's
// store next to orders. Types: "urgent" (urgent phone order from the Emergency screen) and
// "callback" ("Call me back" from Need help? or the tracking page's Support button).
import { MEDICINES } from "./data";

export type RequestType = "urgent" | "callback";
export type RequestStatus = "New" | "Called back" | "Closed";
export const REQUEST_STATUSES: RequestStatus[] = ["New", "Called back", "Closed"];

export const REQUEST_TYPE_LABEL: Record<RequestType, string> = {
  urgent: "Urgent medicine order",
  callback: "Call back",
};
// Lower number = shown first in the admin list.
const PRIORITY: Record<RequestType, number> = { urgent: 0, callback: 1 };

type RequestBase = {
  id: string;
  type: RequestType;
  status: RequestStatus;
  createdAt: number;
  name: string;
  phone: string;
};

export type UrgentRequest = RequestBase & {
  type: "urgent";
  address: string;
  note: string;
  medicine: string; // catalogue name, or what the person typed
  medicineId?: string; // set when it matches our catalogue
  quantity: number;
};

export type PreferredTime = "asap" | "morning" | "afternoon" | "evening";
export const PREFERRED_TIMES: { id: PreferredTime; label: string }[] = [
  { id: "asap", label: "As soon as possible" },
  { id: "morning", label: "Morning" },
  { id: "afternoon", label: "Afternoon" },
  { id: "evening", label: "Evening" },
];
export const preferredTimeLabel = (t: PreferredTime) =>
  PREFERRED_TIMES.find((p) => p.id === t)?.label ?? t;

export type CallbackRequest = RequestBase & {
  type: "callback";
  preferredTime: PreferredTime;
  question: string; // may be empty
  orderId?: string; // set when sent from an order's tracking page
};

export type ServiceRequest = UrgentRequest | CallbackRequest;

// What the request is about, for lists: "Fanigan 200 mg × 2" or the question.
export function requestSubject(r: ServiceRequest): string {
  if (r.type === "urgent") return `${r.medicine} × ${r.quantity}`;
  return r.question || "No question given";
}

export function sortRequests(list: readonly ServiceRequest[]): ServiceRequest[] {
  return [...list].sort((a, b) => PRIORITY[a.type] - PRIORITY[b.type] || b.createdAt - a.createdAt);
}

export function setRequestStatus(
  list: readonly ServiceRequest[],
  id: string,
  status: RequestStatus,
): ServiceRequest[] {
  return list.map((r) => (r.id === id ? { ...r, status } : r));
}

export const countNew = (list: readonly ServiceRequest[]) =>
  list.filter((r) => r.status === "New").length;

// "30 Nov, 14:05"
export function formatRequestTime(ts: number): string {
  return new Date(ts).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

let counter = 0;
export const newRequestId = () =>
  `REQ-${Date.now().toString(36).toUpperCase()}${(counter++).toString(36).toUpperCase()}`;

// ---- Urgent phone order form ----

export type UrgentOrderInput = {
  name: string;
  phone: string;
  medicine: string;
  quantity: string; // as typed
  address: string;
  note: string;
};
export type UrgentOrderErrors = Partial<Record<keyof UrgentOrderInput, string>>;

export const MAX_QUANTITY = 20;
export const URGENT_MAX_LENGTH: Record<keyof UrgentOrderInput, number> = {
  name: 60,
  phone: 20,
  medicine: 80,
  quantity: 2,
  address: 200,
  note: 300,
};

// The catalogue medicine with exactly this name (ignoring case and spaces), if any.
export const findCatalogueMedicine = (name: string) => {
  const n = name.trim().toLowerCase();
  return MEDICINES.find((m) => m.name.toLowerCase() === n);
};

// Up to `limit` catalogue medicines whose name or symptoms match what was typed.
export function matchMedicines(text: string, limit = 5) {
  const t = text.trim().toLowerCase();
  if (!t) return [];
  return MEDICINES.filter(
    (m) => m.name.toLowerCase().includes(t) || m.symptoms.some((s) => s.includes(t)),
  ).slice(0, limit);
}

// Name and phone, checked the same way on every request form.
function validateContact(input: { name: string; phone: string }) {
  const e: { name?: string; phone?: string } = {};
  const digits = input.phone.replace(/\D/g, "");
  if (!input.name.trim()) e.name = "Please enter your name.";
  if (!digits) e.phone = "Please enter your phone number.";
  else if (digits.length < 9 || digits.length > 15)
    e.phone = "Please enter your full phone number, for example +998 90 123 45 67.";
  return e;
}

// One plain-English message per wrong field; an empty object means the form can be sent.
export function validateUrgentOrder(input: UrgentOrderInput): UrgentOrderErrors {
  const e: UrgentOrderErrors = validateContact(input);
  const qty = input.quantity.trim();
  if (!input.medicine.trim()) e.medicine = "Please choose or type a medicine.";
  if (!/^\d+$/.test(qty) || Number(qty) < 1 || Number(qty) > MAX_QUANTITY)
    e.quantity = `Please enter a quantity from 1 to ${MAX_QUANTITY}.`;
  if (!input.address.trim()) e.address = "Please enter the delivery address.";
  for (const key of Object.keys(URGENT_MAX_LENGTH) as (keyof UrgentOrderInput)[]) {
    if (!e[key] && input[key].trim().length > URGENT_MAX_LENGTH[key])
      e[key] = `Please use at most ${URGENT_MAX_LENGTH[key]} characters.`;
  }
  return e;
}

// Turns a valid form into a saved request with status "New".
export function createUrgentRequest(
  input: UrgentOrderInput,
  now = Date.now(),
  id = newRequestId(),
): UrgentRequest {
  const match = findCatalogueMedicine(input.medicine);
  const request: UrgentRequest = {
    id,
    type: "urgent",
    status: "New",
    createdAt: now,
    name: input.name.trim(),
    phone: input.phone.trim(),
    medicine: match?.name ?? input.medicine.trim(),
    quantity: Number(input.quantity.trim()),
    address: input.address.trim(),
    note: input.note.trim(),
  };
  if (match) request.medicineId = match.id;
  return request;
}

// ---- "Call me back" form ----

export type CallbackInput = {
  name: string;
  phone: string;
  preferredTime: PreferredTime;
  question: string;
};
export type CallbackErrors = Partial<Record<keyof CallbackInput, string>>;

export const CALLBACK_MAX_LENGTH = { name: 60, phone: 20, question: 300 } as const;

export function validateCallback(input: CallbackInput): CallbackErrors {
  const e: CallbackErrors = validateContact(input);
  for (const key of Object.keys(CALLBACK_MAX_LENGTH) as (keyof typeof CALLBACK_MAX_LENGTH)[]) {
    if (!e[key] && input[key].trim().length > CALLBACK_MAX_LENGTH[key])
      e[key] = `Please use at most ${CALLBACK_MAX_LENGTH[key]} characters.`;
  }
  if (!PREFERRED_TIMES.some((p) => p.id === input.preferredTime))
    e.preferredTime = "Please choose when we should call.";
  return e;
}

export function createCallbackRequest(
  input: CallbackInput,
  opts: { orderId?: string | undefined; now?: number; id?: string } = {},
): CallbackRequest {
  const request: CallbackRequest = {
    id: opts.id ?? newRequestId(),
    type: "callback",
    status: "New",
    createdAt: opts.now ?? Date.now(),
    name: input.name.trim(),
    phone: input.phone.trim(),
    preferredTime: input.preferredTime,
    question: input.question.trim(),
  };
  if (opts.orderId) request.orderId = opts.orderId;
  return request;
}
