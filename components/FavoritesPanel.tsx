"use client";

import { useEffect, useState } from "react";
import {
  IconX,
  IconTrash,
  IconExternalLink,
  IconHeartFilled,
  IconMapPin,
} from "@tabler/icons-react";
import { useQueries } from "@tanstack/react-query";
import type { Restaurant } from "@/types/restaurant";
import { useFavoritesStore } from "@/stores/useFavoritesStore";
import { useMapStore } from "@/stores/useMapStore";
import { useToastStore } from "@/stores/useToastStore";
import FavoriteDetailsSkeleton from "@/components/FavoriteDetailsSkeleton";
import { RateLimitError, throwIfRateLimited } from "@/utils/rateLimitToast";
import ConfirmModal from "@/components/ConfirmModal";

type FavoritePlaceDetails = Pick<
  Restaurant,
  "id" | "displayName" | "formattedAddress" | "googleMapsUri" | "location"
>;

interface FavoritesPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function FavoritesPanel({
  isOpen,
  onClose,
}: FavoritesPanelProps) {
  const favoriteIds = useFavoritesStore((state) => state.favoriteIds);
  const restaurantDetails = useFavoritesStore(
    (state) => state.restaurantDetails,
  );
  const removeFavorite = useFavoritesStore((state) => state.removeFavorite);
  const clearFavorites = useFavoritesStore((state) => state.clearFavorites);
  const setSelectedRestaurant = useMapStore(
    (state) => state.setSelectedRestaurant,
  );
  const setRestaurantResultsOpen = useMapStore(
    (state) => state.setRestaurantResultsOpen,
  );
  const showToast = useToastStore((state) => state.showToast);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const detailQueries = useQueries({
    queries: favoriteIds.map((id) => ({
      queryKey: ["favorite-place-details", id],

      queryFn: async ({ signal }): Promise<FavoritePlaceDetails> => {
        const response = await fetch(
          `/api/place-details?id=${encodeURIComponent(id)}`,
          { signal },
        );

        throwIfRateLimited(response, "잠시 후 다시 시도해 주세요.");

        if (!response.ok) throw new Error("음식점 정보 조회 실패");

        return response.json();
      },

      enabled: isOpen && !restaurantDetails[id],
      staleTime: 5 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      retry: (failureCount: number, error: unknown) =>
        !(error instanceof RateLimitError) && failureCount < 1,
      refetchOnWindowFocus: false,
    })),
  });

  const handleConfirmClear = () => {
    clearFavorites();
    setIsDeleteModalOpen(false);
    showToast("찜 목록을 모두 삭제했어요.", "success");
  };

  const handleRemoveFavorite = (id: string, restaurantName?: string) => {
    removeFavorite(id);

    showToast(
      restaurantName
        ? `${restaurantName} 찜을 해제했어요.`
        : "찜을 해제했어요.",
      "success",
    );
  };

  const handleViewOnMap = (restaurant: FavoritePlaceDetails) => {
    const { latitude, longitude } = restaurant.location;

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 ||
      Math.abs(longitude) > 180
    ) {
      showToast("음식점 위치 정보를 확인할 수 없어요.", "error");
      return;
    }
    setSelectedRestaurant(restaurant);
    setRestaurantResultsOpen(false);
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (isDeleteModalOpen) setIsDeleteModalOpen(false);
      else onClose();
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isDeleteModalOpen, onClose]);

  return (
    <>
      <button
        type="button"
        onClick={onClose}
        aria-label="찜 목록 닫기"
        aria-hidden={!isOpen}
        inert={!isOpen}
        className={`fixed inset-0 z-40 bg-black/40
          transition-opacity duration-400 ease-in-out
          motion-reduce:transition-none
          ${isOpen ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />
      <aside
        role="dialog"
        aria-modal={isOpen}
        aria-label="찜한 맛집 목록"
        aria-hidden={!isOpen}
        inert={!isOpen}
        className={`app-safe-area fixed inset-y-0 right-0 z-50
          flex w-full max-w-md flex-col bg-white shadow-xl
          transition-transform duration-400 ease-in-out
          motion-reduce:transition-none
          ${isOpen ? "translate-x-0" : "pointer-events-none translate-x-full"}`}
      >
        <div className="flex items-center justify-between border-b border-gray-200 p-5">
          <div>
            <h2 className="text-xl font-bold">찜한 맛집</h2>

            <p className="mt-1 text-sm text-gray-500">
              총 {favoriteIds.length}개
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="rounded-full p-2 hover:bg-gray-100"
          >
            <IconX size={24} />
          </button>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {favoriteIds.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-gray-400">
              <IconHeartFilled size={40} />
              <p>아직 찜한 맛집이 없습니다.</p>
              <p className="text-sm">마음에 드는 음식점의 하트를 눌러보세요.</p>
            </div>
          ) : (
            favoriteIds.map((id, index) => {
              const detailsQuery = detailQueries[index];
              const restaurant = restaurantDetails[id] ?? detailsQuery.data;
              const googleMapsUrl =
                restaurant?.googleMapsUri ||
                `https://www.google.com/maps/search/?api=1&query=restaurant&query_place_id=${encodeURIComponent(id)}`;

              return (
                <div key={id} className="rounded-xl border border-gray-200 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      {restaurant ? (
                        <>
                          <h3 className="font-semibold">
                            {restaurant.displayName.text}
                          </h3>
                          <p className="mt-1 text-sm text-gray-500">
                            {restaurant.formattedAddress}
                          </p>
                        </>
                      ) : detailsQuery.isPending ? (
                        <FavoriteDetailsSkeleton />
                      ) : (
                        <>
                          <h3 className="font-semibold">
                            음식점 정보 확인 불가
                          </h3>
                          {detailsQuery.isError && (
                            <div className="mt-2">
                              <p className="text-sm text-red-500">
                                음식점 정보를 불러오지 못했습니다.
                              </p>
                              <button
                                type="button"
                                onClick={() => void detailsQuery.refetch()}
                                className="mt-2 text-sm text-blue-600 hover:underline"
                              >
                                다시 시도
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleRemoveFavorite(id, restaurant?.displayName.text)
                      }
                      aria-label="찜 해제"
                      className="group flex h-10 w-10 shrink-0 items-center justify-center bg-transparent transition-transform duration-200 hover:scale-110 active:scale-95 focus-visible:rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B5616E] motion-reduce:transition-none"
                    >
                      <IconHeartFilled
                        size={22}
                        className="text-red-500 transition-colors group-hover:text-red-300"
                      />
                    </button>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                    {restaurant?.location && (
                      <button
                        type="button"
                        onClick={() => handleViewOnMap(restaurant)}
                        className="inline-flex items-center gap-1 text-sm font-medium text-[#B5616E] transition-colors hover:text-[#9D5360] hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B5616E]"
                      >
                        <IconMapPin size={16} />내 지도에서 보기
                      </button>
                    )}
                    <a
                      href={googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:underline"
                    >
                      Google 지도에서 보기
                      <IconExternalLink size={16} />
                    </a>
                  </div>
                </div>
              );
            })
          )}
        </div>
        {favoriteIds.length > 0 && (
          <div className="border-t border-gray-200 p-5">
            <button
              type="button"
              onClick={() => setIsDeleteModalOpen(true)}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 py-3 text-red-600 hover:bg-red-50"
            >
              <IconTrash size={18} />
              전체 삭제
            </button>
          </div>
        )}
      </aside>
      <ConfirmModal
        isOpen={isDeleteModalOpen}
        title="찜 목록을 모두 삭제할까요?"
        description={`저장한 맛집 ${favoriteIds.length}개가 삭제됩니다.\n삭제한 찜 목록은 복구할 수 없습니다.`}
        confirmText="전체 삭제"
        onCancel={() => setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmClear}
      />
    </>
  );
}
