// US6 at the UI level: the "Call me back" form and the tracking page's Support button.
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it } from "vitest";

import { CallbackForm, SupportButton } from "@/components/CallbackForm";
import { STORAGE_KEY } from "@/lib/privacy";
import { StoreProvider, useStore } from "@/lib/store";

const saved = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
const withStore = (ui: ReactNode) => render(<StoreProvider>{ui}</StoreProvider>);
const type = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

beforeEach(() => localStorage.clear());

describe("US6: Call me back form", () => {
  it("US6-AC1: shows red messages for a missing name and phone and saves nothing", () => {
    withStore(<CallbackForm onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Call me back" }));
    expect(screen.getByText("Please enter your name.")).toBeInTheDocument();
    expect(
      screen.getByText("Please enter your full phone number, for example +998 90 123 45 67."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Your name/)).toHaveAttribute("aria-invalid", "true");
    expect(screen.queryByRole("status")).toBeNull();
    expect(saved()?.requests ?? []).toEqual([]);
  });

  it("US6-AC2: saves a callback request with the chosen time and thanks the user", async () => {
    withStore(<CallbackForm onClose={() => {}} />);
    type(/Your name/, "Akmal");
    type(/Phone number/, "+998 93 555 44 33");
    fireEvent.click(screen.getByLabelText("Morning"));
    type(/Your question/, "Is Fanigan safe for me?");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Call me back" }));
    });
    expect(screen.getByRole("status")).toHaveTextContent("Thanks! An operator will call you back.");
    expect(screen.getByRole("status")).toHaveTextContent("(demo — no real call is made)");
    await waitFor(() => expect(saved()?.requests).toHaveLength(1));
    expect(saved().requests[0]).toMatchObject({
      type: "callback",
      status: "New",
      name: "Akmal",
      preferredTime: "morning",
      question: "Is Fanigan safe for me?",
    });
    expect(saved().requests[0]).not.toHaveProperty("orderId");
  });

  it("prefills the name and phone from the profile", async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        user: { name: "Dilnoza", phone: "+998 90 111 22 33", conditions: [], healthConsent: false },
      }),
    );
    function OpenWhenLoaded() {
      return useStore().hydrated ? <CallbackForm onClose={() => {}} /> : null;
    }
    withStore(<OpenWhenLoaded />);
    expect(await screen.findByLabelText(/Your name/)).toHaveValue("Dilnoza");
    expect(screen.getByLabelText(/Phone number/)).toHaveValue("+998 90 111 22 33");
    expect(screen.getByLabelText("As soon as possible")).toBeChecked();
  });
});

describe("US6: Support on the tracking page", () => {
  it("US6-AC3: the Support button opens the form and attaches the order number", async () => {
    withStore(<SupportButton orderId="PG-4821" />);
    fireEvent.click(screen.getByRole("button", { name: "Support" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("About order PG-4821");
    type(/Your name/, "Akmal");
    type(/Phone number/, "+998 93 555 44 33");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Call me back" }));
    });
    await waitFor(() => expect(saved()?.requests).toHaveLength(1));
    expect(saved().requests[0]).toMatchObject({ type: "callback", orderId: "PG-4821" });
  });
});
