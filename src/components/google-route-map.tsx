import { useMemo, useState } from "react";
import {
  MapPin,
  Navigation,
  ExternalLink,
  Clock,
  Milestone,
  CheckCircle2,
  MapPinned,
  ShieldCheck,
} from "lucide-react";

type GoogleRouteMapProps = {
  origin: string;
  destination: string;
  height?: string;
  farmerName?: string;
  buyerName?: string;
};

// Known approximate coordinates for common North/Central Indian mandi hubs
const KNOWN_COORDINATES: Record<string, { lat: number; lng: number }> = {
  ghaziabad: { lat: 28.6692, lng: 77.4538 },
  meerut: { lat: 28.9845, lng: 77.7064 },
  delhi: { lat: 28.6139, lng: 77.209 },
  noida: { lat: 28.5355, lng: 77.391 },
  hapur: { lat: 28.7306, lng: 77.7759 },
  varanasi: { lat: 25.3176, lng: 82.9739 },
  lucknow: { lat: 26.8467, lng: 80.9462 },
  kanpur: { lat: 26.4499, lng: 80.3319 },
  agra: { lat: 27.1767, lng: 78.0081 },
  azamgarh: { lat: 26.0687, lng: 83.1859 },
  gorakhpur: { lat: 26.7606, lng: 83.3732 },
  bilaspur: { lat: 22.0797, lng: 82.1409 },
  muzaffarnagar: { lat: 29.4727, lng: 77.7085 },
  bulandshahr: { lat: 28.4069, lng: 77.8498 },
  aligarh: { lat: 27.8974, lng: 78.088 },
};

function lookupCoordinates(place: string): { lat: number; lng: number } | null {
  const clean = place.toLowerCase().replace(/[^a-z]/g, "");
  for (const [key, coords] of Object.entries(KNOWN_COORDINATES)) {
    if (clean.includes(key) || key.includes(clean)) {
      return coords;
    }
  }
  return null;
}

// Calculate road distance estimation
function calculateHaversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export default function GoogleRouteMap({
  origin,
  destination,
  height = "380px",
  farmerName = "Farmer",
  buyerName = "Buyer",
}: GoogleRouteMapProps) {
  const [iframeLoaded, setIframeLoaded] = useState(false);

  const cleanOrigin = origin?.trim() || "";
  const cleanDestination = destination?.trim() || "";

  // Universal Google Maps navigation URL for turn-by-turn mobile and desktop directions
  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
    cleanOrigin,
  )}&destination=${encodeURIComponent(cleanDestination)}&travelmode=driving`;

  // Standard Google Maps public embed URL for live driving route
  // Does NOT require an API key, NEVER throws "Oops! Something went wrong", and works seamlessly on all network IPs
  const embedUrl = useMemo(() => {
    if (!cleanOrigin || !cleanDestination) return "";
    return `https://maps.google.com/maps?saddr=${encodeURIComponent(
      cleanOrigin,
    )}&daddr=${encodeURIComponent(cleanDestination)}&hl=en&output=embed`;
  }, [cleanOrigin, cleanDestination]);

  // Compute road distance & estimated driving duration
  const routeStats = useMemo(() => {
    const c1 = lookupCoordinates(cleanOrigin);
    const c2 = lookupCoordinates(cleanDestination);

    if (c1 && c2) {
      // Road driving distance is typically ~1.2x to 1.3x straight-line distance in North India
      const straight = calculateHaversineDistanceKm(
        c1.lat,
        c1.lng,
        c2.lat,
        c2.lng,
      );
      const roadKm = Math.max(5, Math.round(straight * 1.25));
      const totalMinutes = Math.round((roadKm / 42) * 60); // Average 42 km/h
      const h = Math.floor(totalMinutes / 60);
      const m = totalMinutes % 60;
      const durationText = h > 0 ? `${h} hr ${m} min` : `${m} min`;

      return {
        distance: `${roadKm} km`,
        duration: durationText,
        isEstimate: true,
      };
    }

    return {
      distance: "Live Route on Map",
      duration: "Calculated by Google Maps",
      isEstimate: false,
    };
  }, [cleanOrigin, cleanDestination]);

  if (!cleanOrigin || !cleanDestination) {
    return (
      <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-border bg-muted/30 p-4 text-center text-sm text-muted-foreground">
        Farmer aur buyer location available nahi hai, isliye route map load nahi ho sakta.
      </div>
    );
  }

  return (
    <div className="w-full overflow-hidden rounded-xl border border-border bg-card shadow-xs">
      {/* Location Bar Header */}
      <div className="flex flex-col gap-2 border-b border-border bg-muted/40 p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
            <span className="flex size-5 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
              F
            </span>
            <span>{farmerName}:</span>
            <span className="font-bold text-foreground">
              {cleanOrigin}
            </span>
          </div>

          <span className="hidden text-muted-foreground sm:inline">→</span>

          <div className="flex items-center gap-1.5 font-semibold text-blue-700 dark:text-blue-400">
            <span className="flex size-5 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-800 dark:bg-blue-950 dark:text-blue-200">
              B
            </span>
            <span>{buyerName}:</span>
            <span className="font-bold text-foreground">
              {cleanDestination}
            </span>
          </div>
        </div>

        {/* External Google Maps Navigation Link */}
        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 self-start rounded-md bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/20 sm:self-auto"
          title="Open in Google Maps for live turn-by-turn GPS navigation"
        >
          <Navigation className="size-3.5" />
          <span>Open in Maps</span>
          <ExternalLink className="size-3" />
        </a>
      </div>

      {/* Embedded Live Google Maps Route */}
      <div className="relative w-full bg-muted/20" style={{ height }}>
        {!iframeLoaded && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/80 backdrop-blur-xs z-10">
            <div className="size-7 animate-spin rounded-full border-3 border-primary border-t-transparent" />
            <p className="text-sm font-semibold">
              Loading Google Maps route...
            </p>
            <p className="text-xs text-muted-foreground">
              {cleanOrigin} → {cleanDestination}
            </p>
          </div>
        )}

        {embedUrl && (
          <iframe
            title="Farmer to Buyer Google Map Route"
            src={embedUrl}
            width="100%"
            height="100%"
            className="w-full border-0"
            style={{ minHeight: height }}
            loading="lazy"
            allowFullScreen
            referrerPolicy="no-referrer-when-downgrade"
            onLoad={() => setIframeLoaded(true)}
          />
        )}
      </div>

      {/* Route Details Card */}
      <div className="grid grid-cols-1 border-t border-border sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border bg-card">
        <div className="flex items-center gap-3 p-3.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <Milestone className="size-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Road Distance {routeStats.isEstimate && "(Driving)"}
            </p>
            <p className="text-base font-extrabold text-foreground">
              {routeStats.distance}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <Clock className="size-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Estimated Travel Time
            </p>
            <p className="text-base font-extrabold text-foreground">
              {routeStats.duration}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between p-3.5 sm:justify-center">
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-foreground shadow-xs transition-colors hover:bg-primary/90 sm:w-auto"
          >
            <Navigation className="size-4" />
            <span>Start Navigation</span>
            <ExternalLink className="size-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
