// US3: voice search in the search bar, with a mocked browser SpeechRecognition.
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SearchBar } from "@/components/SearchBar";
import { StoreProvider } from "@/lib/store";
import { transcriptOf, VOICE_MESSAGES, voiceErrorMessage } from "@/lib/voice";

const navigate = vi.fn();
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }));

// Stands in for the browser's SpeechRecognition; the test plays the events.
class FakeRecognition {
  static last: FakeRecognition | null = null;
  lang = "";
  interimResults = false;
  continuous = true;
  maxAlternatives = 0;
  onresult: ((e: { results: { transcript: string }[][] }) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  start = vi.fn();
  stop = vi.fn();
  abort = vi.fn();
  constructor() {
    FakeRecognition.last = this;
  }
  say(...pieces: string[]) {
    act(() => this.onresult?.({ results: pieces.map((transcript) => [{ transcript }]) }));
  }
  fail(error: string) {
    act(() => this.onerror?.({ error }));
    this.end();
  }
  end() {
    act(() => this.onend?.());
  }
}

type W = { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
const win = window as unknown as W;

function renderBar() {
  render(
    <StoreProvider>
      <SearchBar />
    </StoreProvider>,
  );
}
const micButton = () => screen.queryByRole("button", { name: "Search by voice" });
const startListening = () => {
  fireEvent.click(micButton()!);
  return FakeRecognition.last!;
};

beforeEach(() => {
  localStorage.clear();
  navigate.mockClear();
  FakeRecognition.last = null;
  win.webkitSpeechRecognition = FakeRecognition;
});
afterEach(() => {
  delete win.SpeechRecognition;
  delete win.webkitSpeechRecognition;
});

describe("US3: voice search", () => {
  it("US3-AC1: hides the microphone button when the browser has no speech recognition", () => {
    delete win.webkitSpeechRecognition;
    renderBar();
    expect(micButton()).toBeNull();
    expect(screen.getByRole("textbox", { name: "Search medicines" })).toBeInTheDocument();
  });

  it("US3-AC2: shows a large 'Search by voice' button when speech recognition is available", () => {
    renderBar();
    expect(micButton()).toHaveClass("h-12", "w-12");
  });

  it("US3-AC3: listens in English, shows the words live, then searches for the recognised phrase", () => {
    renderBar();
    const rec = startListening();
    expect(rec.start).toHaveBeenCalledOnce();
    expect(rec.lang).toBe("en-US");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Listening… say a medicine or how you feel",
    );
    expect(micButton()).toHaveAttribute("aria-pressed", "true");

    rec.say("head");
    expect(screen.getByRole("textbox")).toHaveValue("head");
    expect(navigate).not.toHaveBeenCalled();

    rec.say("headache", " pills");
    rec.end();
    expect(navigate).toHaveBeenCalledWith({ to: "/search", search: { q: "headache pills" } });
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("US3-AC4: explains in plain English when microphone access is blocked", () => {
    renderBar();
    startListening().fail("not-allowed");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Microphone access is blocked. Allow it in your browser settings, or type instead.",
    );
    expect(screen.queryByRole("status")).toBeNull();
    expect(micButton()).toHaveAttribute("aria-pressed", "false");
    expect(navigate).not.toHaveBeenCalled();
  });

  it("US3-AC5: says 'We didn't hear anything' when speech ends with no words", () => {
    renderBar();
    startListening().end();
    expect(screen.getByRole("alert")).toHaveTextContent("We didn't hear anything. Try again.");
    expect(navigate).not.toHaveBeenCalled();
  });

  it("US3-AC6: Stop cancels listening and resets the button without searching", () => {
    renderBar();
    const rec = startListening();
    rec.say("aspirin");
    fireEvent.click(screen.getByRole("button", { name: "Stop" }));
    expect(rec.abort).toHaveBeenCalledOnce();
    expect(screen.queryByRole("status")).toBeNull();
    expect(micButton()).toHaveAttribute("aria-pressed", "false");

    rec.fail("aborted"); // the browser's late events after Stop change nothing
    expect(navigate).not.toHaveBeenCalled();
    expect(screen.queryByRole("alert")).toBeNull();

    // The button works again afterwards.
    expect(startListening()).not.toBe(rec);
  });

  it("never stays in the listening state when the browser refuses to start", () => {
    win.webkitSpeechRecognition = class extends FakeRecognition {
      override start = vi.fn(() => {
        throw new Error("InvalidStateError");
      });
    };
    renderBar();
    startListening();
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByRole("alert")).toHaveTextContent(VOICE_MESSAGES.generic);
  });
});

describe("voice helpers", () => {
  it("maps error codes to plain-English messages", () => {
    expect(voiceErrorMessage("not-allowed")).toBe(VOICE_MESSAGES.blocked);
    expect(voiceErrorMessage("service-not-allowed")).toBe(VOICE_MESSAGES.blocked);
    expect(voiceErrorMessage("no-speech")).toBe(VOICE_MESSAGES.noSpeech);
    expect(voiceErrorMessage("network")).toBe(VOICE_MESSAGES.generic);
    expect(voiceErrorMessage("aborted")).toBeNull();
  });

  it("joins recognised pieces into one tidy phrase", () => {
    expect(transcriptOf([[{ transcript: " sore" }], [{ transcript: "  throat " }]])).toBe(
      "sore throat",
    );
  });
});
