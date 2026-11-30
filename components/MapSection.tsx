"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Restaurant } from "@/types/restaurant";
import { useRestaurantMarkers } from "@/hooks/useRestaurantMarkers";
import { useSelectedRestaurantMarker } from "@/hooks/useSelectedRestaurantMarker";
import { useCurrentLocationMarker } from "@/hooks/useCurrentLocationMarker";
import { useOutsideClick } from "@/hooks/useOutsideClick";
import { useMapStore } from "@/stores/useMapStore";
import { useKakaoMapLoader } from "@/hooks/useKakaoMapLoader";
import MapErrorState from "@/components/MapErrorState";
import RestaurantMarkerPreview from "@/components/RestaurantMarkerPreview";

interface MapSectionProps {
  latitude: number | null;
  longitude: number | null;
  searchLatitude: number | null;
  searchLongitude: number | null;
  onResetLocation: () => void;
  restaurants: Restaurant[];
  onReturnToSearchLocation: () => void;
  loading: boolean;
  error: string | null;
}

function MapSection({
  latitude,
  longitude,
  searchLatitude,
  searchLongitude,
  onResetLocation,
  restaurants,
  onReturnToSearchLocation,
}: MapSectionProps) {
  const mapSectionRef = useRef<HTMLElement>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const hasSearchCenter = searchLatitude !== null && searchLongitude !== null;
  const initialLatitude = hasSearchCenter ? searchLatitude : latitude;
  const initialLongitude = hasSearchCenter ? searchLongitude : longitude;
  const {
    mapRef,
    mapReady,
    status: mapStatus,
    retry: retryLoadMap,
  } = useKakaoMapLoader(mapContainerRef, initialLatitude, initialLongitude);
  const radiusCircleRef = useRef<kakao.maps.Circle | null>(null);
  const [isSelectingLocation, setIsSelectingLocation] = useState(false);
  const searchPinRef = useRef<kakao.maps.Marker | null>(null);
  const previewRestaurantId = useMapStore((state) => state.previewRestaurantId);
  const setPreviewRestaurantId = useMapStore(
    (state) => state.setPreviewRestaurantId,
  );
  const selectedRestaurant = useMapStore((state) => state.selectedRestaurant);
  const selectedRestaurantPreviewOpen = useMapStore(
    (state) => state.selectedRestaurantPreviewOpen,
  );
  const setSelectedRestaurantPreviewOpen = useMapStore(
    (state) => state.setSelectedRestaurantPreviewOpen,
  );
  const setSearchCenter = useMapStore((state) => state.setSearchCenter);
  const handleMarkerSelect = useCallback(
    (restaurant: Restaurant) => {
      setSelectedRestaurantPreviewOpen(false);
      setPreviewRestaurantId(restaurant.id);
    },
    [setSelectedRestaurantPreviewOpen],
  );

  const handleSelectedMarkerSelect = useCallback(() => {
    setPreviewRestaurantId(null);
    setSelectedRestaurantPreviewOpen(true);
  }, [setSelectedRestaurantPreviewOpen]);

  const closePreview = useCallback(() => {
    setPreviewRestaurantId(null);
    setSelectedRestaurantPreviewOpen(false);
  }, [setSelectedRestaurantPreviewOpen]);

  useRestaurantMarkers({
    mapReady,
    mapRef,
    restaurants,
    searchLatitude,
    searchLongitude,
    onMarkerSelect: handleMarkerSelect,
  });

  useSelectedRestaurantMarker({
    mapReady,
    mapRef,
    mapContainerRef,
    selectedRestaurant,
    searchLatitude,
    searchLongitude,
    onMarkerSelect: handleSelectedMarkerSelect,
  });

  useCurrentLocationMarker({
    mapReady,
    mapRef,
    latitude,
    longitude,
  });

  const radius = useMapStore((state) => state.radius);
  const returnToSearchCenterRequestId = useMapStore(
    (state) => state.returnToSearchCenterRequestId,
  );
  const lastHandledReturnRequestIdRef = useRef(0);
  const isSelectedRestaurantPreview =
    selectedRestaurantPreviewOpen && selectedRestaurant !== null;
  const previewRestaurant =
    (isSelectedRestaurantPreview ? selectedRestaurant : null) ??
    restaurants.find((restaurant) => restaurant.id === previewRestaurantId) ??
    null;
  useOutsideClick(mapSectionRef, closePreview, previewRestaurant !== null);

  const handleStartSelecting = () => {
    if (!mapRef.current) return;

    closePreview();
    setIsSelectingLocation(true);
  };

  const handleConfirmLocation = () => {
    if (!mapRef.current) return;

    const center = mapRef.current.getCenter();
    const latitude = center.getLat();
    const longitude = center.getLng();

    closePreview();
    setSearchCenter({ latitude, longitude });
    setIsSelectingLocation(false);
  };

  const handleCancelSelecting = () => {
    setIsSelectingLocation(false);
  };

  const handleReturnCurrentLocation = () => {
    if (!mapRef.current) return;
    if (latitude === null || longitude === null) return;

    closePreview();
    const currentPosition = new window.kakao.maps.LatLng(latitude, longitude);
    mapRef.current.panTo(currentPosition);
    setIsSelectingLocation(false);
    onResetLocation();
  };

  const handleReturnToSearchLocation = () => {
    if (!mapRef.current) return;
    if (searchLatitude === null || searchLongitude === null) return;

    closePreview();
    const position = new window.kakao.maps.LatLng(
      searchLatitude,
      searchLongitude,
    );

    mapRef.current.panTo(position);
    onReturnToSearchLocation();
  };

  useEffect(() => {
    if (!mapReady || !mapRef.current) return;

    const map = mapRef.current;
    const handleMapClick = () => {
      closePreview();
    };

    window.kakao.maps.event.addListener(map, "click", handleMapClick);

    return () => {
      window.kakao.maps.event.removeListener(map, "click", handleMapClick);
    };
  }, [mapReady, mapRef, closePreview]);

  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    if (searchLatitude === null || searchLongitude === null) return;

    const currentPosition = new window.kakao.maps.LatLng(
      searchLatitude,
      searchLongitude,
    );

    if (radiusCircleRef.current) radiusCircleRef.current.setMap(null);

    radiusCircleRef.current = new window.kakao.maps.Circle({
      center: currentPosition,
      radius,
      strokeWeight: 3,
      strokeColor: "#B5616E",
      strokeOpacity: 1,
      fillOpacity: 0,
    });

    radiusCircleRef.current.setMap(mapRef.current);
  }, [searchLatitude, searchLongitude, radius, mapReady]);

  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    if (isSelectingLocation) {
      searchPinRef.current?.setMap(null);
      return;
    }
    if (searchLatitude === null || searchLongitude === null) return;
    if (searchLatitude === latitude && searchLongitude === longitude) {
      searchPinRef.current?.setMap(null);
      return;
    }

    const position = new window.kakao.maps.LatLng(
      searchLatitude,
      searchLongitude,
    );

    if (!searchPinRef.current) {
      const markerImage = new window.kakao.maps.MarkerImage(
        "/search-pin.svg",
        new window.kakao.maps.Size(90, 78),
        {
          offset: new window.kakao.maps.Point(45, 78),
        },
      );

      searchPinRef.current = new window.kakao.maps.Marker({
        position,
        image: markerImage,
        zIndex: 30,
      });
    } else {
      searchPinRef.current.setPosition(position);
    }

    searchPinRef.current.setMap(mapRef.current);
  }, [
    latitude,
    longitude,
    searchLatitude,
    searchLongitude,
    isSelectingLocation,
    mapReady,
  ]);

  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    if (searchLatitude === null || searchLongitude === null) return;

    const map = mapRef.current;
    const currentCenter = map.getCenter();

    if (
      Math.abs(currentCenter.getLat() - searchLatitude) < 1e-7 &&
      Math.abs(currentCenter.getLng() - searchLongitude) < 1e-7
    ) {
      return;
    }

    const searchPosition = new window.kakao.maps.LatLng(
      searchLatitude,
      searchLongitude,
    );

    map.setCenter(searchPosition);
  }, [searchLatitude, searchLongitude, mapReady]);

  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    if (searchLatitude === null || searchLongitude === null) return;
    if (returnToSearchCenterRequestId === 0) return;
    if (lastHandledReturnRequestIdRef.current === returnToSearchCenterRequestId)
      return;

    lastHandledReturnRequestIdRef.current = returnToSearchCenterRequestId;
    const position = new window.kakao.maps.LatLng(
      searchLatitude,
      searchLongitude,
    );

    mapRef.current.panTo(position);
  }, [
    returnToSearchCenterRequestId,
    mapReady,
    mapRef,
    searchLatitude,
    searchLongitude,
  ]);

  useEffect(() => {
    if (!mapReady || !mapContainerRef.current || !mapRef.current) return;

    const map = mapRef.current;
    const observer = new ResizeObserver(() => {
      map.relayout();
    });

    observer.observe(mapContainerRef.current);

    return () => observer.disconnect();
  }, [mapReady]);

  return (
    <section ref={mapSectionRef} className="min-w-0 lg:h-full">
      <div className="relative lg:h-full">
        <div
          ref={mapContainerRef}
          className={`h-[48svh] min-h-[340px] w-full lg:h-full ${
            mapReady ? "" : "invisible"
          }`}
        />
        {mapStatus === "loading" && (
          <div
            role="status"
            className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-[#FCF9F9]"
          >
            <span
              aria-hidden="true"
              className="h-9 w-9 animate-spin rounded-full border-[3px] border-[#EAD2D6] border-t-[#B5616E] motion-reduce:animate-none"
            />
            <p className="text-sm font-medium text-[#776C6F]">
              지도를 불러오는 중...
            </p>
          </div>
        )}
        {mapStatus === "error" && <MapErrorState onRetry={retryLoadMap} />}
        {isSelectingLocation && mapReady && (
          <div className="pointer-events-none absolute top-1/2 left-1/2 z-20 -translate-x-1/2 -translate-y-full">
            <img
              src="/select-location-pin.svg"
              width={40}
              height={51}
              alt=""
              aria-hidden="true"
            />
          </div>
        )}
        {mapReady && (
          <div className="absolute bottom-3 left-1/2 z-30 flex w-[calc(100%-24px)] -translate-x-1/2 flex-wrap justify-center gap-2 lg:bottom-4 lg:w-auto lg:max-w-[95%]">
            <button
              type="button"
              onClick={handleReturnCurrentLocation}
              disabled={latitude === null || longitude === null}
              className="whitespace-nowrap rounded-full bg-[#B5616E] px-3 py-2.5 text-xs font-semibold text-white shadow-lg transition-colors hover:bg-[#9D5360] disabled:opacity-50 sm:px-5 sm:py-3 sm:text-base"
            >
              내 위치로
            </button>
            {!isSelectingLocation ? (
              <>
                <button
                  type="button"
                  onClick={handleStartSelecting}
                  className="whitespace-nowrap rounded-full border border-[#D9B1B6] bg-white px-3 py-2.5 text-xs font-semibold text-[#9D5360] shadow-lg transition-colors hover:bg-[#F8EFF0] sm:px-5 sm:py-3 sm:text-base"
                >
                  검색 위치 지정
                </button>
                {selectedRestaurant && (
                  <button
                    type="button"
                    onClick={handleReturnToSearchLocation}
                    className="whitespace-nowrap rounded-full border border-[#E8D3D7] bg-[#F8EFF0] px-3 py-2.5 text-xs font-semibold text-[#783E50] shadow-lg transition-colors hover:bg-[#EEDDE0] sm:px-5 sm:py-3 sm:text-base"
                  >
                    검색 위치로 돌아가기
                  </button>
                )}
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleConfirmLocation}
                  className="whitespace-nowrap rounded-full bg-[#B5616E] px-3 py-2.5 text-xs font-semibold text-white shadow-lg transition-colors hover:bg-[#9D5360] sm:px-5 sm:py-3 sm:text-base"
                >
                  이 위치에서 검색
                </button>
                <button
                  type="button"
                  onClick={handleCancelSelecting}
                  className="whitespace-nowrap rounded-full border border-[#DDD5D5] bg-white px-3 py-2.5 text-xs font-semibold text-[#685D60] shadow-lg transition-colors hover:bg-[#F4F1F1] sm:px-5 sm:py-3 sm:text-base"
                >
                  취소
                </button>
              </>
            )}
          </div>
        )}
        {mapReady && previewRestaurant && (
          <div
            className={
              isSelectedRestaurantPreview
                ? "[@media(hover:hover)_and_(pointer:fine)]:hidden"
                : ""
            }
          >
            <RestaurantMarkerPreview
              restaurant={previewRestaurant}
              searchLatitude={searchLatitude}
              searchLongitude={searchLongitude}
              onClose={closePreview}
            />
          </div>
        )}
      </div>
    </section>
  );
}

export default MapSection;
