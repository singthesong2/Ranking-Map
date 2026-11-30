import type { Restaurant } from "@/types/restaurant";

export function getSafeGoogleMapsUrl(
  candidate: unknown,
  placeId: unknown,
): string | undefined {
  if (typeof candidate === "string") {
    try {
      const url = new URL(candidate);

      const isGoogleMapsHost =
        url.hostname === "maps.google.com" ||
        ((url.hostname === "www.google.com" || url.hostname === "google.com") &&
          (url.pathname === "/maps" || url.pathname.startsWith("/maps/")));

      if (
        url.protocol === "https:" &&
        isGoogleMapsHost &&
        url.username === "" &&
        url.password === "" &&
        url.port === ""
      ) {
        return url.href;
      }
    } catch {}
  }

  if (typeof placeId !== "string" || !placeId.trim() || placeId.length > 256) {
    return undefined;
  }

  const fallback = new URL("https://www.google.com/maps/search/");

  fallback.searchParams.set("api", "1");
  fallback.searchParams.set("query", "restaurant");
  fallback.searchParams.set("query_place_id", placeId);

  return fallback.href;
}

export function sanitizeRestaurantGoogleMapsUrl(
  restaurant: Restaurant,
): Restaurant {
  return {
    ...restaurant,
    googleMapsUri: getSafeGoogleMapsUrl(
      restaurant.googleMapsUri,
      restaurant.id,
    ),
  };
}
