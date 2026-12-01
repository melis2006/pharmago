// US4: urgent phone orders become requests the operator sees in the admin panel.
import { describe, expect, it } from "vitest";

import {
  countNew,
  createCallbackRequest,
  createUrgentRequest,
  matchMedicines,
  setRequestStatus,
  sortRequests,
  validateCallback,
  validateUrgentOrder,
  type CallbackInput,
  type ServiceRequest,
  type UrgentOrderInput,
} from "@/lib/requests";

const valid: UrgentOrderInput = {
  name: "Dilnoza",
  phone: "+998 90 123 45 67",
  medicine: "Fanigan 200 mg",
  quantity: "2",
  address: "Amir Temur 15, Yunusobod, Tashkent",
  note: "",
};

const req = (id: string, createdAt: number, status: ServiceRequest["status"] = "New") =>
  ({ ...createUrgentRequest(valid, createdAt, id), status }) satisfies ServiceRequest;

describe("US4: urgent phone order validation", () => {
  it("US4-AC1: accepts a complete form", () => {
    expect(validateUrgentOrder(valid)).toEqual({});
  });

  it("US4-AC1: gives a clear message for every missing required field", () => {
    const errors = validateUrgentOrder({
      name: " ",
      phone: "+998 ",
      medicine: "",
      quantity: "",
      address: "",
      note: "",
    });
    expect(errors).toEqual({
      name: "Please enter your name.",
      phone: "Please enter your full phone number, for example +998 90 123 45 67.",
      medicine: "Please choose or type a medicine.",
      quantity: "Please enter a quantity from 1 to 20.",
      address: "Please enter the delivery address.",
    });
  });

  it("rejects a short phone number and quantities outside 1–20", () => {
    expect(validateUrgentOrder({ ...valid, phone: "12345" }).phone).toMatch(/full phone number/);
    expect(validateUrgentOrder({ ...valid, quantity: "0" }).quantity).toBeDefined();
    expect(validateUrgentOrder({ ...valid, quantity: "21" }).quantity).toBeDefined();
    expect(validateUrgentOrder({ ...valid, quantity: "1.5" }).quantity).toBeDefined();
    expect(validateUrgentOrder({ ...valid, quantity: "20" }).quantity).toBeUndefined();
  });

  it("allows a medicine that is not in our catalogue", () => {
    expect(validateUrgentOrder({ ...valid, medicine: "Insulin pen" })).toEqual({});
  });
});

describe("US4: saving an urgent request", () => {
  it("US4-AC2: saves type 'urgent', status 'New', the time and the trimmed form", () => {
    const r = createUrgentRequest({ ...valid, name: "  Dilnoza ", note: " tonight " }, 1000, "R1");
    expect(r).toEqual({
      id: "R1",
      type: "urgent",
      status: "New",
      createdAt: 1000,
      name: "Dilnoza",
      phone: "+998 90 123 45 67",
      medicine: "Fanigan 200 mg",
      medicineId: "fanigan",
      quantity: 2,
      address: "Amir Temur 15, Yunusobod, Tashkent",
      note: "tonight",
    });
  });

  it("links a catalogue medicine typed in any case, and keeps a typed one as it is", () => {
    expect(createUrgentRequest({ ...valid, medicine: "fanigan 200 MG" }).medicineId).toBe(
      "fanigan",
    );
    const typed = createUrgentRequest({ ...valid, medicine: "Insulin pen" });
    expect(typed.medicine).toBe("Insulin pen");
    expect(typed.medicineId).toBeUndefined();
  });

  it("suggests catalogue medicines by name or symptom", () => {
    expect(matchMedicines("fani").map((m) => m.id)).toContain("fanigan");
    expect(matchMedicines("")).toEqual([]);
  });
});

describe("US4: requests in the admin panel", () => {
  it("US4-AC3: shows urgent requests first, then the newest first", () => {
    const older = req("old", 1000);
    const newer = req("new", 3000);
    const middle = req("mid", 2000);
    expect(sortRequests([older, newer, middle]).map((r) => r.id)).toEqual(["new", "mid", "old"]);
  });

  it("US4-AC4: changes the status New → Called back → Closed and counts the New ones", () => {
    let list: ServiceRequest[] = [req("a", 1), req("b", 2)];
    expect(countNew(list)).toBe(2);
    list = setRequestStatus(list, "a", "Called back");
    expect(list.find((r) => r.id === "a")?.status).toBe("Called back");
    expect(countNew(list)).toBe(1);
    list = setRequestStatus(list, "a", "Closed");
    expect(list.find((r) => r.id === "a")?.status).toBe("Closed");
    expect(list.find((r) => r.id === "b")?.status).toBe("New");
  });
});

const callback: CallbackInput = {
  name: "Akmal",
  phone: "+998 93 555 44 33",
  preferredTime: "evening",
  question: "Can I take Fanigan with tea?",
};

describe("US6: call me back requests", () => {
  it("US6-AC1: accepts a complete form; the question is optional", () => {
    expect(validateCallback(callback)).toEqual({});
    expect(validateCallback({ ...callback, question: "" })).toEqual({});
  });

  it("US6-AC1: asks for the name and a full phone number with clear messages", () => {
    expect(validateCallback({ ...callback, name: "  ", phone: "+998 " })).toEqual({
      name: "Please enter your name.",
      phone: "Please enter your full phone number, for example +998 90 123 45 67.",
    });
    expect(validateCallback({ ...callback, phone: "" }).phone).toBe(
      "Please enter your phone number.",
    );
    expect(validateCallback({ ...callback, question: "x".repeat(301) }).question).toBe(
      "Please use at most 300 characters.",
    );
  });

  it("US6-AC2: saves type 'callback', status 'New', the time, preferred time and question", () => {
    expect(
      createCallbackRequest({ ...callback, name: " Akmal " }, { now: 5000, id: "C1" }),
    ).toEqual({
      id: "C1",
      type: "callback",
      status: "New",
      createdAt: 5000,
      name: "Akmal",
      phone: "+998 93 555 44 33",
      preferredTime: "evening",
      question: "Can I take Fanigan with tea?",
    });
  });

  it("US6-AC3: keeps the order number when sent from an order", () => {
    expect(createCallbackRequest(callback, { orderId: "PG-1234" }).orderId).toBe("PG-1234");
    expect(createCallbackRequest(callback)).not.toHaveProperty("orderId");
  });

  it("US6-AC4: lists urgent requests first, then call-backs, each newest first", () => {
    const list: ServiceRequest[] = [
      createCallbackRequest(callback, { now: 4000, id: "cb-new" }),
      req("urgent-old", 1000),
      createCallbackRequest(callback, { now: 2000, id: "cb-old" }),
      req("urgent-new", 3000),
    ];
    expect(sortRequests(list).map((r) => r.id)).toEqual([
      "urgent-new",
      "urgent-old",
      "cb-new",
      "cb-old",
    ]);
  });

  it("US6-AC5: call-backs use the same statuses and count as New", () => {
    let list: ServiceRequest[] = [createCallbackRequest(callback, { id: "c" }), req("u", 1)];
    expect(countNew(list)).toBe(2);
    list = setRequestStatus(list, "c", "Called back");
    expect(list[0]?.status).toBe("Called back");
    expect(countNew(list)).toBe(1);
  });
});
