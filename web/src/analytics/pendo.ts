import type { NewTrip } from "../api/trips";

// Pendo Track Events. The Pendo agent (window.pendo) attaches the visitor and account
// itself, so the properties sent here only describe the event.
export type TrackProperties = Record<string, string | number | boolean>;

interface PendoAgent {
  track: (eventName: string, properties?: TrackProperties) => void;
}

declare global {
  interface Window {
    pendo?: PendoAgent;
  }
}

/** Sends a Pendo Track Event. Does nothing when the Pendo agent isn't loaded, and never throws. */
export function trackEvent(eventName: string, properties: TrackProperties = {}): void {
  try {
    window.pendo?.track(eventName, properties);
  } catch {
    // Tracking must never break the app.
  }
}

/** The number of days a trip lasts, counting both the start and end dates. */
function tripLengthDays(trip: NewTrip): number | undefined {
  const start = Date.parse(trip.startDate);
  const end = Date.parse(trip.endDate);
  if (Number.isNaN(start) || Number.isNaN(end)) return undefined;
  return Math.round((end - start) / 86_400_000) + 1;
}

/** The trip details sent with the trip Track Events. */
export function tripProperties(trip: NewTrip): TrackProperties {
  const properties: TrackProperties = {
    destination: trip.destination.slice(0, 100),
    travelers: trip.travelers,
  };
  const lengthDays = tripLengthDays(trip);
  if (lengthDays !== undefined) {
    properties.trip_length_days = lengthDays;
  }
  return properties;
}
