import { useCallback, useEffect, useRef, useState } from "react";

// Voice search with the browser's built-in Web Speech API. PharmaGO never records or stores the
// audio itself; in some browsers (for example Chrome) the browser maker's service turns it into text.

// The parts of SpeechRecognition we use (the API is not in TypeScript's DOM types yet).
export type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
export type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

type SpeechWindow = {
  SpeechRecognition?: SpeechRecognitionCtor;
  webkitSpeechRecognition?: SpeechRecognitionCtor;
};

/** The browser's SpeechRecognition constructor, or null when it has none (e.g. Firefox, the server). */
export function getSpeechRecognition(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as SpeechWindow;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export const VOICE_MESSAGES = {
  blocked: "Microphone access is blocked. Allow it in your browser settings, or type instead.",
  noSpeech: "We didn't hear anything. Try again.",
  generic: "Voice search didn't work. Please try again, or type instead.",
} as const;

/** A plain-English message for a SpeechRecognition error code, or null to show nothing. */
export function voiceErrorMessage(code: string): string | null {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return VOICE_MESSAGES.blocked;
    case "no-speech":
      return VOICE_MESSAGES.noSpeech;
    case "aborted":
      return null; // we stopped it ourselves
    default:
      return VOICE_MESSAGES.generic;
  }
}

/** Joins every recognised piece (final and still-changing) into one phrase. */
export function transcriptOf(results: ArrayLike<ArrayLike<{ transcript: string }>>): string {
  return Array.from(results, (r) => r[0]?.transcript ?? "")
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Listens once in English. `onWords` gets the words live while the person speaks; `onDone` gets
 * the whole phrase when they stop. `stop()` cancels without searching.
 */
export function useVoiceSearch({
  onWords,
  onDone,
}: {
  onWords: (text: string) => void;
  onDone: (text: string) => void;
}) {
  // Decided after mounting, so the server render and the first client render match.
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<SpeechRecognitionLike | null>(null);
  const handlers = useRef({ onWords, onDone });
  handlers.current = { onWords, onDone };

  useEffect(() => {
    setSupported(getSpeechRecognition() !== null);
    return () => rec.current?.abort();
  }, []);

  const start = useCallback(() => {
    const Ctor = getSpeechRecognition();
    if (!Ctor || rec.current) return;
    const r = new Ctor();
    r.lang = "en-US";
    r.interimResults = true;
    r.continuous = false;
    r.maxAlternatives = 1;
    let text = "";
    let failed = false;
    r.onresult = (e) => {
      text = transcriptOf(e.results);
      handlers.current.onWords(text);
    };
    r.onerror = (e) => {
      failed = true;
      setError(voiceErrorMessage(e.error));
      // Leave the listening state at once; some browsers send no "end" after an error.
      if (rec.current === r) rec.current = null;
      setListening(false);
    };
    r.onend = () => {
      const current = rec.current === r;
      if (current) rec.current = null;
      setListening(false);
      if (!current || failed) return; // cancelled with Stop, or already reported
      if (text) handlers.current.onDone(text);
      else setError(VOICE_MESSAGES.noSpeech);
    };
    setError(null);
    rec.current = r;
    setListening(true);
    try {
      r.start();
    } catch {
      rec.current = null;
      setListening(false);
      setError(VOICE_MESSAGES.generic);
    }
  }, []);

  const stop = useCallback(() => {
    const r = rec.current;
    rec.current = null; // its "end" event is then ignored, so nothing is searched
    setListening(false);
    r?.abort();
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return { supported, listening, error, start, stop, clearError };
}
