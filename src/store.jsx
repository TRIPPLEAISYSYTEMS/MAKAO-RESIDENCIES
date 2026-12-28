import React, { createContext, useContext, useState, useEffect, useMemo } from "react";
import { initialHomes } from "./data";
import { slugifyTitle } from "./utils/pricing";

const HOMES_KEY = "dimora.postedHomes.v1";
const BOOKINGS_KEY = "dimora.bookings.v1";

const StoreContext = createContext(null);

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }) {
  const [postedHomes, setPostedHomes] = useState(() => loadJson(HOMES_KEY, []));
  const [bookings, setBookings] = useState(() => loadJson(BOOKINGS_KEY, []));
  const [storageWarning, setStorageWarning] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(HOMES_KEY, JSON.stringify(postedHomes));
      setStorageWarning(false);
    } catch {
      setStorageWarning(true);
    }
  }, [postedHomes]);

  useEffect(() => {
    try {
      localStorage.setItem(BOOKINGS_KEY, JSON.stringify(bookings));
    } catch {
      setStorageWarning(true);
    }
  }, [bookings]);

  const homes = useMemo(() => {
    const merged = [...postedHomes, ...initialHomes];
    return merged.map((h, i) => ({
      ...h,
      i,
      url: "/homes/" + h.slug,
    }));
  }, [postedHomes]);

  function addListing(draft) {
    const existingSlugs = homes.map((h) => h.slug);
    const slug = slugifyTitle(draft.name, existingSlugs);
    const entry = {
      ...draft,
      slug,
      url: "/homes/" + slug,
      curated: false,
      createdAt: new Date().toISOString(),
      mapX: draft.mapX ?? 20 + Math.round(((postedHomes.length * 19) % 60)),
      mapY: draft.mapY ?? 30 + Math.round(((postedHomes.length * 23) % 45)),
    };
    setPostedHomes((prev) => [entry, ...prev]);
    return entry;
  }

  function updateListing(slug, patch) {
    setPostedHomes((prev) =>
      prev.map((h) => (h.slug === slug ? { ...h, ...patch, slug, url: "/homes/" + slug } : h)),
    );
  }

  function deleteListing(slug) {
    setPostedHomes((prev) => prev.filter((h) => h.slug !== slug));
  }

  function recordBooking(booking) {
    const entry = {
      ...booking,
      recordedAt: new Date().toISOString(),
    };
    setBookings((prev) => [entry, ...prev.slice(0, 19)]);
    return entry;
  }

  function getHomeBySlug(slug) {
    return homes.find((h) => h.slug === slug) || null;
  }

  const value = useMemo(
    () => ({
      homes,
      postedHomes,
      bookings,
      storageWarning,
      addListing,
      updateListing,
      deleteListing,
      recordBooking,
      getHomeBySlug,
    }),
    [homes, postedHomes, bookings, storageWarning],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
