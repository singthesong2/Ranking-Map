import { create } from "zustand";
import type { Restaurant } from "@/types/restaurant";

interface SearchCenter {
  latitude: number;
  longitude: number;
}

interface MapStore {
  searchCenter: SearchCenter | null;
  selectedRestaurant: Restaurant | null;
  selectedRestaurantPreviewOpen: boolean;
  previewRestaurantId: string | null;
  restaurantResultsOpen: boolean;
  returnToSearchCenterRequestId: number;
  radius: number;

  setSearchCenter: (center: SearchCenter | null) => void;
  setSelectedRestaurant: (restaurant: Restaurant | null) => void;
  setSelectedRestaurantPreviewOpen: (open: boolean) => void;
  setPreviewRestaurantId: (id: string | null) => void;
  setRestaurantResultsOpen: (open: boolean) => void;
  requestReturnToSearchCenter: () => void;
  setRadius: (radius: number) => void;
}

export const useMapStore = create<MapStore>()((set) => ({
  searchCenter: null,
  selectedRestaurant: null,
  selectedRestaurantPreviewOpen: false,
  previewRestaurantId: null,
  restaurantResultsOpen: true,
  returnToSearchCenterRequestId: 0,
  radius: 1000,

  setSearchCenter: (center) =>
    set({
      searchCenter: center,
      selectedRestaurant: null,
      selectedRestaurantPreviewOpen: false,
      previewRestaurantId: null,
    }),

  setSelectedRestaurant: (restaurant) =>
    set({
      selectedRestaurant: restaurant,
      selectedRestaurantPreviewOpen: false,
      previewRestaurantId: null,
    }),

  setSelectedRestaurantPreviewOpen: (open) =>
    set({
      selectedRestaurantPreviewOpen: open,
    }),

  setPreviewRestaurantId: (id) =>
    set({
      previewRestaurantId: id,
    }),

  setRestaurantResultsOpen: (open) =>
    set({
      restaurantResultsOpen: open,
    }),

  requestReturnToSearchCenter: () =>
    set((state) => ({
      returnToSearchCenterRequestId: state.returnToSearchCenterRequestId + 1,
    })),

  setRadius: (radius) =>
    set({
      radius,
    }),
}));
