const DAY_MS = 86400000;

export const iso = (t) => new Date(t).toISOString().slice(0, 10);

export const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" }).format(
    new Date(),
  );

export const plus = (d, n) => iso(Date.parse(d) + DAY_MS * n);

export const nightsBetween = (start, end) =>
  Math.round((Date.parse(end) - Date.parse(start)) / DAY_MS);

export const formatDate = (
  d,
  options = { day: "numeric", month: "short", year: "numeric" },
) => new Date(d).toLocaleDateString("en-GB", { timeZone: "UTC", ...options });

export const euro = (n) =>
  new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(n || 0));

export function isValidFutureDate(d, refToday = today()) {
  return (
    typeof d === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(d) &&
    Number.isFinite(Date.parse(d)) &&
    iso(d) === d &&
    d >= refToday &&
    d <= plus(refToday, 730)
  );
}

/**
 * Pure per-night pricing breakdown including weekend surcharge and peak season (Jun-Sep).
 */
export function calculateNightlyFees(home, startDate, length) {
  if (!home || !startDate || !length || length <= 0) return [];
  const baseRate = Number(home.rate) || 0;
  const weekendExtra = Number(home.weekendSurcharge ?? 45);
  const peakExtra = Number(home.peakSurcharge ?? 80);
  const count = Math.min(length, 90);

  return Array.from({ length: count }, (_, i) => {
    const dt = new Date(plus(startDate, i));
    const day = dt.getUTCDay();
    const month = dt.getUTCMonth();
    const isWeekend = day === 5 || day === 6; // Fri & Sat nights
    const isPeak = month >= 5 && month <= 8; // Jun-Sep
    return {
      date: plus(startDate, i),
      base: baseRate,
      weekend: isWeekend ? weekendExtra : 0,
      peak: isPeak ? peakExtra : 0,
      total: baseRate + (isWeekend ? weekendExtra : 0) + (isPeak ? peakExtra : 0),
    };
  });
}

/**
 * Full transparent stay quote calculation used across listing pages, /pricing, and /reservations.
 */
export function calculateStayQuote(
  home,
  { start, end, adults = 2, kids = 0, addons = [], offer = null, refToday = today() } = {},
) {
  const validStart = isValidFutureDate(start, refToday) ? start : null;
  const validEnd =
    validStart && isValidFutureDate(end, refToday) && end > validStart ? end : null;
  const length = validEnd ? nightsBetween(validStart, validEnd) : 0;
  const guests = (Number(adults) || 0) + (Number(kids) || 0);
  const minNights = Math.max(offer?.min || 1, Number(home?.minNights) || 1);

  if (!home || !validStart || !validEnd || length <= 0) {
    return {
      ready: false,
      length: 0,
      guests,
      nightly: [],
      baseSubtotal: 0,
      discountLabel: null,
      discountAmount: 0,
      cleaningFee: Number(home?.cleaningFee ?? 0),
      serviceFee: 0,
      addonsSubtotal: 0,
      total: 0,
      averagePerNight: 0,
      available: false,
      error: null,
    };
  }

  if (length > 90) {
    return {
      ready: false,
      length,
      guests,
      nightly: [],
      baseSubtotal: 0,
      discountLabel: null,
      discountAmount: 0,
      cleaningFee: 0,
      serviceFee: 0,
      addonsSubtotal: 0,
      total: 0,
      averagePerNight: 0,
      available: false,
      error: "Stays can run up to 90 nights.",
    };
  }

  if (guests < 1 || guests > (home.max || 12)) {
    return {
      ready: false,
      length,
      guests,
      nightly: [],
      baseSubtotal: 0,
      discountLabel: null,
      discountAmount: 0,
      cleaningFee: Number(home.cleaningFee ?? 0),
      serviceFee: 0,
      addonsSubtotal: 0,
      total: 0,
      averagePerNight: 0,
      available: false,
      error: `${home.name} accommodates up to ${home.max} guests.`,
    };
  }

  if (length < minNights) {
    return {
      ready: false,
      length,
      guests,
      nightly: [],
      baseSubtotal: 0,
      discountLabel: null,
      discountAmount: 0,
      cleaningFee: Number(home.cleaningFee ?? 0),
      serviceFee: 0,
      addonsSubtotal: 0,
      total: 0,
      averagePerNight: 0,
      available: false,
      error: `Minimum stay is ${minNights} ${minNights === 1 ? "night" : "nights"}.`,
    };
  }

  const nightly = calculateNightlyFees(home, validStart, length);
  const baseSubtotal = nightly.reduce((sum, n) => sum + n.total, 0);

  // Pick the single best discount percentage among weekly, monthly, and active offer
  const weeklyPct = length >= 7 ? Number(home.weeklyDiscount ?? 10) : 0;
  const monthlyPct = length >= 28 ? Number(home.monthlyDiscount ?? 20) : 0;
  const offerPct = offer?.discount ? Math.round(offer.discount * 100) : 0;

  let discountPct = 0;
  let discountLabel = null;
  if (monthlyPct >= weeklyPct && monthlyPct >= offerPct && monthlyPct > 0) {
    discountPct = monthlyPct;
    discountLabel = `Monthly stay (−${monthlyPct}%)`;
  } else if (offerPct >= weeklyPct && offerPct > 0) {
    discountPct = offerPct;
    discountLabel = `${offer.name} (−${offerPct}%)`;
  } else if (weeklyPct > 0) {
    discountPct = weeklyPct;
    discountLabel = `Weekly stay (−${weeklyPct}%)`;
  }

  const discountAmount = Math.round((baseSubtotal * discountPct) / 100);
  const discountedNights = baseSubtotal - discountAmount;
  const cleaningFee = Math.max(0, Math.round(Number(home.cleaningFee ?? 0)));
  const serviceFeePct = Math.max(0, Number(home.serviceFeePct ?? 8));
  const serviceFee = Math.round(((discountedNights + cleaningFee) * serviceFeePct) / 100);

  const addonsSubtotal = (addons || []).reduce(
    (sum, item) => sum + (item.id === offer?.gift ? 0 : Number(item.price) || 0),
    0,
  );

  const total = discountedNights + cleaningFee + serviceFee + addonsSubtotal;
  const averagePerNight = Math.round(discountedNights / length);

  return {
    ready: true,
    length,
    guests,
    nightly,
    baseSubtotal,
    discountPct,
    discountLabel,
    discountAmount,
    cleaningFee,
    serviceFeePct,
    serviceFee,
    addonsSubtotal,
    total,
    averagePerNight,
    available: true,
    error: null,
  };
}

/**
 * Generates a unique kebab-case slug for newly posted listings.
 */
export function slugifyTitle(title, existingSlugs = []) {
  const base =
    String(title || "")
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "home";
  const taken = new Set(existingSlugs);
  if (!taken.has(base)) return base;
  let i = 2;
  while (taken.has(`${base}-${i}`)) i += 1;
  return `${base}-${i}`;
}

/**
 * Validates host listing submissions before persisting. Never fills missing required fields silently.
 */
export function validateListingDraft(draft) {
  const errors = {};
  if (!draft || typeof draft !== "object") {
    return { valid: false, errors: { form: "Listing data is missing." } };
  }

  const name = String(draft.name || "").trim();
  const location = String(draft.location || "").trim();
  const summary = String(draft.copy || "").trim();
  const rate = Number(draft.rate);
  const cleaningFee = Number(draft.cleaningFee ?? 0);
  const size = Number(draft.size);
  const max = Number(draft.max);
  const bedrooms = Number(draft.bedrooms);
  const bathrooms = Number(draft.bathrooms);
  const minNights = Number(draft.minNights ?? 1);

  if (name.length < 3) errors.name = "Enter a listing name of at least 3 characters.";
  if (location.length < 2) errors.location = "Enter a city, region, or neighbourhood.";
  if (summary.length < 20) errors.copy = "Write a brief description (at least 20 characters).";
  if (!Number.isFinite(rate) || rate < 30 || rate > 25000) {
    errors.rate = "Nightly rate must be between €30 and €25,000.";
  }
  if (!Number.isFinite(cleaningFee) || cleaningFee < 0 || cleaningFee > 2500) {
    errors.cleaningFee = "Cleaning fee must be between €0 and €2,500.";
  }
  if (!Number.isFinite(size) || size < 15 || size > 3000) {
    errors.size = "Floor area must be between 15 and 3,000 m².";
  }
  if (!Number.isInteger(max) || max < 1 || max > 24) {
    errors.max = "Guest capacity must be a whole number from 1 to 24.";
  }
  if (!Number.isInteger(bedrooms) || bedrooms < 1 || bedrooms > 16) {
    errors.bedrooms = "Bedrooms must be a whole number from 1 to 16.";
  }
  if (!Number.isFinite(bathrooms) || bathrooms < 1 || bathrooms > 16) {
    errors.bathrooms = "Bathrooms must be between 1 and 16.";
  }
  if (!Number.isInteger(minNights) || minNights < 1 || minNights > 30) {
    errors.minNights = "Minimum stay must be 1 to 30 nights.";
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

/**
 * Filter listings for directory search & controls.
 */
export function filterHomes(homes, { type = "All", query = "", maxRate = 0, minGuests = 0 } = {}) {
  const q = String(query || "").trim().toLowerCase();
  return (homes || []).filter((h) => {
    if (type !== "All" && h.type !== type) return false;
    if (maxRate > 0 && Number(h.rate) > maxRate) return false;
    if (minGuests > 0 && Number(h.max) < minGuests) return false;
    if (q) {
      const hay = `${h.name} ${h.location} ${h.type} ${h.line} ${h.copy} ${(h.amenities || []).join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}
