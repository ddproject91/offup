"use client";

import { useAuth } from "@/components/auth/AuthProvider";
import { useFavorites } from "@/components/favorites/FavoritesProvider";

export default function FavoriteButton({ eventId }: { eventId: string }) {
  const { user } = useAuth();
  const { favoriteIds, toggleFavorite } = useFavorites();
  const isFavorite = favoriteIds.has(eventId);

  function handleClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      window.location.href = "/login";
      return;
    }
    toggleFavorite(eventId);
  }

  return (
    <button
      type="button"
      className={`fav-btn${isFavorite ? " on" : ""}`}
      onClick={handleClick}
      aria-label={isFavorite ? "찜 해제" : "찜하기"}
    >
      <svg viewBox="0 0 24 24"><use href="#heart" /></svg>
    </button>
  );
}
