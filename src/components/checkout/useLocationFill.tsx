"use client";

import { useState } from "react";

export type GeoResult = { city: string; pincode: string; state: string };

/**
 * "Use my location": browser geolocation + reverse geocoding (BigDataCloud's free client-side endpoint,
 * no API key). Fails gracefully with a human message on denial, timeout or lookup failure.
 */
export function useLocationFill() {
  const [status, setStatus] = useState<"idle" | "locating" | "error" | "done">("idle");
  const [message, setMessage] = useState<string | null>(null);

  async function locate(): Promise<GeoResult | null> {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setStatus("error");
      setMessage("Your browser doesn't support location. Please type your city and pincode.");
      return null;
    }
    setStatus("locating");
    setMessage(null);
    try {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 }),
      );
      const { latitude, longitude } = pos.coords;
      const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`;
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error("lookup");
      const data = (await res.json()) as { city?: string; locality?: string; postcode?: string; principalSubdivision?: string };
      const result = { city: data.city || data.locality || "", pincode: (data.postcode || "").replace(/\D/g, "").slice(0, 6), state: data.principalSubdivision || "" };
      if (!result.city && !result.pincode) throw new Error("empty");
      setStatus("done");
      setMessage(result.pincode ? `Filled from your location: ${result.city} ${result.pincode}` : `Filled city: ${result.city}. Please add the pincode.`);
      return result;
    } catch (err) {
      setStatus("error");
      const denied = typeof GeolocationPositionError !== "undefined" && err instanceof GeolocationPositionError && err.code === err.PERMISSION_DENIED;
      setMessage(denied ? "Location permission was denied. Please enter the city and pincode manually." : "We couldn't find your location. Please enter the city and pincode manually.");
      return null;
    }
  }

  return { locate, status, message };
}

export function LocationButton({ onFill }: { onFill: (r: GeoResult) => void }) {
  const { locate, status, message } = useLocationFill();
  return (
    <div>
      <button
        type="button"
        onClick={async () => {
          const r = await locate();
          if (r) onFill(r);
        }}
        disabled={status === "locating"}
        className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-espresso underline-offset-4 hover:text-gold hover:underline disabled:opacity-50"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
          <circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /><circle cx="12" cy="12" r="7" />
        </svg>
        {status === "locating" ? "Locating…" : "Use my location"}
      </button>
      {message && <p role="status" className={`mt-1 text-xs ${status === "error" ? "text-danger" : "text-taupe"}`}>{message}</p>}
    </div>
  );
}
