// US5: the Emergency screen — call 103, what to tell the operator, urgent phone order.
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CallAmbulance, OperatorInfo, UrgentOrderForm } from "@/components/Emergency";
import { formatAccuracy, formatCoords, LOCATION_MESSAGES } from "@/lib/location";
import { STORAGE_KEY } from "@/lib/privacy";
import { StoreProvider, useStore } from "@/lib/store";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children, className }: { to: string; children: ReactNode; className?: string }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
}));

const saved = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
const withStore = (ui: ReactNode) => render(<StoreProvider>{ui}</StoreProvider>);

type Geo = Pick<Geolocation, "getCurrentPosition">;
function mockGeolocation(geo: Geo | undefined) {
  Object.defineProperty(navigator, "geolocation", { configurable: true, value: geo });
}

beforeEach(() => localStorage.clear());
afterEach(() => mockGeolocation(undefined));

describe("US5: call ambulance", () => {
  it("US5-AC1: asks first, and the confirm button is a real tel:103 link", () => {
    render(<CallAmbulance />);
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /call ambulance/i }));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent(
      "This will call the real ambulance service — 103. Only use it in a real emergency.",
    );
    expect(screen.getByRole("link", { name: /yes, call 103/i })).toHaveAttribute("href", "tel:103");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("US5-AC2: always shows 103 large, with a hint for computers", () => {
    render(<CallAmbulance />);
    expect(screen.getByText("103")).toHaveClass("text-7xl");
    expect(screen.getByText("On a computer? Call 103 from your phone.")).toBeInTheDocument();
  });
});

describe("US5: what to tell the operator", () => {
  it("US5-AC3: shows the default address and health conditions only with consent", async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        user: { name: "A", phone: "+998", conditions: ["diabetes"], healthConsent: true },
        addresses: [
          {
            id: "1",
            isDefault: true,
            city: "Tashkent",
            district: "Yunusobod",
            street: "Amir Temur 15",
            apartment: "",
            entrance: "",
            note: "",
          },
        ],
      }),
    );
    withStore(<OperatorInfo />);
    expect(await screen.findByText("Amir Temur 15, Yunusobod, Tashkent")).toBeInTheDocument();
    expect(screen.getByText("Diabetes")).toBeInTheDocument();
    expect(
      screen.getByText("Stay calm. Say your address first, then what happened."),
    ).toBeInTheDocument();
  });

  it("hides health conditions without consent and shows a hint when logged out", async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        user: { name: "A", phone: "+998", conditions: ["diabetes"], healthConsent: false },
      }),
    );
    const { unmount } = withStore(<OperatorInfo />);
    expect(await screen.findByText(/None saved/)).toBeInTheDocument();
    expect(screen.queryByText("Diabetes")).toBeNull();
    unmount();

    localStorage.clear();
    withStore(<OperatorInfo />);
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login");
  });

  it("US5-AC4: shows rounded coordinates and accuracy with a Copy button", () => {
    mockGeolocation({
      getCurrentPosition: (ok) =>
        ok({
          coords: { latitude: 41.311081234, longitude: 69.279737891, accuracy: 18.4 },
        } as GeolocationPosition),
    });
    withStore(<OperatorInfo />);
    fireEvent.click(screen.getByRole("button", { name: "Show my location" }));
    expect(screen.getByText("41.31108, 69.27974")).toBeInTheDocument();
    expect(screen.getByText("Accuracy: about 18 m")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy" })).toBeInTheDocument();
    // Shown only: the location is not written to storage.
    expect(localStorage.getItem(STORAGE_KEY) ?? "").not.toContain("41.31");
  });

  it("US5-AC5: explains a blocked location permission in plain English", () => {
    mockGeolocation({
      getCurrentPosition: (_ok, fail) =>
        fail?.({ code: 1, message: "denied" } as GeolocationPositionError),
    });
    withStore(<OperatorInfo />);
    fireEvent.click(screen.getByRole("button", { name: "Show my location" }));
    expect(screen.getByRole("alert")).toHaveTextContent(LOCATION_MESSAGES.denied);
    expect(screen.getByRole("button", { name: "Show my location" })).toBeEnabled();
  });

  it("explains when the location is unavailable or the browser has no geolocation", () => {
    mockGeolocation({
      getCurrentPosition: (_ok, fail) =>
        fail?.({ code: 2, message: "" } as GeolocationPositionError),
    });
    const { unmount } = withStore(<OperatorInfo />);
    fireEvent.click(screen.getByRole("button", { name: "Show my location" }));
    expect(screen.getByRole("alert")).toHaveTextContent(LOCATION_MESSAGES.unavailable);
    unmount();

    mockGeolocation(undefined);
    withStore(<OperatorInfo />);
    fireEvent.click(screen.getByRole("button", { name: "Show my location" }));
    expect(screen.getByRole("alert")).toHaveTextContent(LOCATION_MESSAGES.unsupported);
  });

  it("formats coordinates to 5 decimals and accuracy in m or km", () => {
    expect(formatCoords(41.3, -69.123456)).toBe("41.30000, -69.12346");
    expect(formatAccuracy(0.2)).toBe("about 1 m");
    expect(formatAccuracy(1500)).toBe("about 1.5 km");
  });
});

describe("US5: urgent phone order form", () => {
  it("US5-AC6: shows red messages for empty required fields and saves nothing", async () => {
    withStore(<UrgentOrderForm onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Send request" }));
    expect(screen.getByText("Please enter your name.")).toBeInTheDocument();
    expect(screen.getByText("Please choose or type a medicine.")).toBeInTheDocument();
    expect(screen.getByText("Please enter the delivery address.")).toBeInTheDocument();
    expect(screen.getByLabelText(/Your name/)).toHaveAttribute("aria-invalid", "true");
    expect(screen.queryByRole("status")).toBeNull();
    expect(saved()?.requests ?? []).toEqual([]);
  });

  it("US5-AC7: saves an urgent request with status New and confirms the call-back", async () => {
    withStore(<UrgentOrderForm onClose={() => {}} />);
    const type = (label: RegExp, value: string) =>
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    type(/Your name/, "Dilnoza");
    type(/Phone number/, "+998 90 123 45 67");
    type(/^Medicine/, "fani");
    fireEvent.click(screen.getByRole("button", { name: /Fanigan 200 mg/ }));
    fireEvent.click(screen.getByRole("button", { name: "One pack more" }));
    type(/Delivery address/, "Amir Temur 15, Tashkent");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Send request" }));
    });

    expect(screen.getByRole("status")).toHaveTextContent(
      "Request sent. An operator will call you back within 5 minutes.",
    );
    expect(screen.getByRole("status")).toHaveTextContent("(demo — no real call is made)");
    await waitFor(() => expect(saved()?.requests).toHaveLength(1));
    expect(saved().requests[0]).toMatchObject({
      type: "urgent",
      status: "New",
      name: "Dilnoza",
      medicine: "Fanigan 200 mg",
      medicineId: "fanigan",
      quantity: 2,
      address: "Amir Temur 15, Tashkent",
    });
    expect(typeof saved().requests[0].createdAt).toBe("number");
  });

  it("prefills name, phone and address from the profile", async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        user: { name: "Dilnoza", phone: "+998 90 111 22 33", conditions: [], healthConsent: false },
        addresses: [
          {
            id: "1",
            isDefault: true,
            city: "Tashkent",
            district: "Chilonzor",
            street: "Bunyodkor 5",
            apartment: "12",
            entrance: "",
            note: "",
          },
        ],
      }),
    );
    // On the page the form opens on a tap, after the store has read the saved data.
    function OpenWhenLoaded() {
      return useStore().hydrated ? <UrgentOrderForm onClose={() => {}} /> : null;
    }
    withStore(<OpenWhenLoaded />);
    expect(await screen.findByLabelText(/Your name/)).toHaveValue("Dilnoza");
    expect(screen.getByLabelText(/Phone number/)).toHaveValue("+998 90 111 22 33");
    expect(screen.getByLabelText(/Delivery address/)).toHaveValue(
      "Bunyodkor 5, apt 12, Chilonzor, Tashkent",
    );
  });
});
