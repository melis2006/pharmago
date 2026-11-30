// US4: urgent phone orders become requests the operator sees in the admin panel.
import { describe, expect, it } from "vitest";

import {
  countNew,
  createUrgentRequest,
  matchMedicines,
  setRequestStatus,
  sortRequests,
  validateUrgentOrder,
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
    // Callback requests (next task) will get a lower priority than urgent ones; the sort keys on type first.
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
