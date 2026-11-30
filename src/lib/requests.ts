// Requests people send to the PharmaGO operator (pure, unit-tested). Saved in this browser's
// store next to orders. Only "urgent" exists now; "callback" requests come next and reuse
// everything here except the form.
import { MEDICINES } from "./data";

export type RequestType = "urgent";
export type RequestStatus = "New" | "Called back" | "Closed";
export const REQUEST_STATUSES: RequestStatus[] = ["New", "Called back", "Closed"];

export const REQUEST_TYPE_LABEL: Record<RequestType, string> = {
  urgent: "Urgent medicine order",
};
// Lower number = shown first in the admin list.
const PRIORITY: Record<RequestType, number> = { urgent: 0 };

type RequestBase = {
  id: string;
  type: RequestType;
  status: RequestStatus;
  createdAt: number;
  name: string;
  phone: string;
  address: string;
  note: string;
};

export type UrgentRequest = RequestBase & {
  type: "urgent";
  medicine: string; // catalogue name, or what the person typed
  medicineId?: string; // set when it matches our catalogue
  quantity: number;
};

export type ServiceRequest = UrgentRequest;

// What the request is about, for lists: "Fanigan 200 mg × 2".
export function requestSubject(r: ServiceRequest): string {
  return `${r.medicine} × ${r.quantity}`;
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

// One plain-English message per wrong field; an empty object means the form can be sent.
export function validateUrgentOrder(input: UrgentOrderInput): UrgentOrderErrors {
  const e: UrgentOrderErrors = {};
  const name = input.name.trim();
  const digits = input.phone.replace(/\D/g, "");
  const qty = input.quantity.trim();
  if (!name) e.name = "Please enter your name.";
  if (!digits) e.phone = "Please enter your phone number.";
  else if (digits.length < 9 || digits.length > 15)
    e.phone = "Please enter your full phone number, for example +998 90 123 45 67.";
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
