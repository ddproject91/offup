"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";

interface FavoritesContextValue {
  favoriteIds: Set<string>;
  loading: boolean;
  toggleFavorite: (eventId: string) => Promise<void>;
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [supabase] = useState(() => createClient());
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    if (!user) {
      setFavoriteIds(new Set());
      setLoading(false);
      return;
    }

    setLoading(true);
    supabase
      .from("favorites")
      .select("event_id")
      .eq("user_id", user.id)
      .then(({ data }) => {
        if (!active) return;
        setFavoriteIds(new Set((data ?? []).map((row) => row.event_id as string)));
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, supabase]);

  const toggleFavorite = useCallback(
    async (eventId: string) => {
      if (!user) return;
      const isFavorite = favoriteIds.has(eventId);

      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (isFavorite) next.delete(eventId);
        else next.add(eventId);
        return next;
      });

      if (isFavorite) {
        await supabase.from("favorites").delete().eq("user_id", user.id).eq("event_id", eventId);
      } else {
        await supabase.from("favorites").insert({ user_id: user.id, event_id: eventId });
      }
    },
    [user, favoriteIds, supabase],
  );

  return (
    <FavoritesContext.Provider value={{ favoriteIds, loading, toggleFavorite }}>
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites(): FavoritesContextValue {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error("useFavorites must be used within FavoritesProvider");
  return ctx;
}
