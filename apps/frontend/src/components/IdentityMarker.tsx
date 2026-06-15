import type { ReactElement } from "react";

import type { SafeUser } from "../api/types.js";

const markerClasses = ["identity-marker--sky", "identity-marker--blue", "identity-marker--gold", "identity-marker--orange"];
const fallbackMarkerClass = "identity-marker--sky";

export interface IdentityMarkerProps {
  readonly size?: "small" | "medium";
  readonly user: SafeUser;
}

/** Renders a compact, color-varied user identity marker. */
export function IdentityMarker({ size = "medium", user }: IdentityMarkerProps): ReactElement {
  return (
    <span aria-hidden="true" className={`identity-marker ${getMarkerClass(user.username)} identity-marker--${size}`}>
      {getInitial(user.username)}
    </span>
  );
}

/** Returns the first display character for a username. */
function getInitial(username: string): string {
  return username.trim().slice(0, 1).toUpperCase() || "?";
}

/** Returns a stable marker color class from a username. */
function getMarkerClass(username: string): string {
  const sum = [...username].reduce(
    /** Accumulates character codes into a stable color index seed. */
    (total, character) => total + character.charCodeAt(0),
    0
  );
  const markerClass = markerClasses[sum % markerClasses.length];

  return markerClass ?? fallbackMarkerClass;
}
