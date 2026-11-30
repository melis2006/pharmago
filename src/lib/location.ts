import { useCallback, useState } from "react";

// "Show my location" on the Emergency screen: the browser's Geolocation API, shown on screen only.
// Nothing is saved or sent anywhere.

export const LOCATION_MESSAGES = {
  denied:
    "Location access is blocked. Allow it in your browser settings, or tell the operator your address.",
  unavailable: "We couldn't find your location. Tell the operator your address instead.",
  timeout: "Finding your location took too long. Try again, or tell the operator your address.",
  unsupported: "This browser can't show your location. Tell the operator your address instead.",
} as const;

// GeolocationPositionError codes: 1 permission denied, 2 position unavailable, 3 timeout.
export function locationErrorMessage(code: number): string {
  if (code === 1) return LOCATION_MESSAGES.denied;
  if (code === 3) return LOCATION_MESSAGES.timeout;
  return LOCATION_MESSAGES.unavailable;
}

// 5 decimal places is about 1 metre, more than a phone's GPS can really tell.
export function formatCoords(latitude: number, longitude: number): string {
  return `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
}

// "about 20 m", "about 1.5 km"
export function formatAccuracy(metres: number): string {
  if (metres >= 1000) return `about ${(metres / 1000).toFixed(1)} km`;
  return `about ${Math.max(1, Math.round(metres))} m`;
}

export type LocationState =
  | { status: "idle" }
  | { status: "finding" }
  | { status: "found"; coords: string; accuracy: string }
  | { status: "error"; message: string };

export function useMyLocation() {
  const [state, setState] = useState<LocationState>({ status: "idle" });
  const find = useCallback(() => {
    const geo = typeof navigator === "undefined" ? undefined : navigator.geolocation;
    if (!geo) {
      setState({ status: "error", message: LOCATION_MESSAGES.unsupported });
      return;
    }
    setState({ status: "finding" });
    geo.getCurrentPosition(
      (p) =>
        setState({
          status: "found",
          coords: formatCoords(p.coords.latitude, p.coords.longitude),
          accuracy: formatAccuracy(p.coords.accuracy),
        }),
      (err) => setState({ status: "error", message: locationErrorMessage(err.code) }),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  }, []);
  return { state, find };
}
