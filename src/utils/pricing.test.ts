import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateNightlyFees,
  calculateStayQuote,
  slugifyTitle,
  validateListingDraft,
  filterHomes,
} from "./pricing";

const sampleHome = {
  slug: "villa-aurelia",
  name: "Villa Aurelia",
  type: "Villa",
  location: "Amalfi Coast, Italy",
  line: "Limestone villa over the bay",
  copy: "A calm coastal stone villa with heated infinity pool.",
  rate: 400,
  weekendSurcharge: 50,
  peakSurcharge: 100,
  cleaningFee: 120,
  serviceFeePct: 10,
  weeklyDiscount: 15,
  monthlyDiscount: 25,
  minNights: 2,
  max: 6,
  bedrooms: 3,
  bathrooms: 3,
  size: 210,
  amenities: ["Pool", "Sea view"],
};

test("calculateNightlyFees adds weekend and peak season surcharges accurately", () => {
  // 2027-07-02 is a Friday in July (peak + weekend)
  const fees = calculateNightlyFees(sampleHome, "2027-07-02", 3);
  assert.equal(fees.length, 3);
  assert.equal(fees[0].base, 400);
  assert.equal(fees[0].weekend, 50); // Friday
  assert.equal(fees[0].peak, 100); // July
  assert.equal(fees[0].total, 550);
  assert.equal(fees[1].weekend, 50); // Saturday
  assert.equal(fees[2].weekend, 0); // Sunday
  assert.equal(fees[2].total, 500);
});

test("calculateStayQuote applies weekly discount, cleaning fee, and service fee", () => {
  // Off-peak 7 nights starting Monday 2027-03-01 (5 weekdays + Fri + Sat)
  const quote = calculateStayQuote(sampleHome, {
    start: "2027-03-01",
    end: "2027-03-08",
    adults: 4,
    kids: 0,
    refToday: "2026-12-28",
  });
  assert.equal(quote.ready, true);
  assert.equal(quote.length, 7);
  // 7 * 400 + 2 * 50 = 2900
  assert.equal(quote.baseSubtotal, 2900);
  assert.equal(quote.discountPct, 15);
  assert.equal(quote.discountAmount, 435);
  const discounted = 2900 - 435; // 2465
  assert.equal(quote.cleaningFee, 120);
  // 10% of (2465 + 120 = 2585) = 259
  assert.equal(quote.serviceFee, 259);
  assert.equal(quote.total, 2465 + 120 + 259);
});

test("calculateStayQuote honors minimum stay and guest capacity limits", () => {
  const tooShort = calculateStayQuote(sampleHome, {
    start: "2027-03-10",
    end: "2027-03-11",
    adults: 2,
    refToday: "2026-12-28",
  });
  assert.equal(tooShort.ready, false);
  assert.match(tooShort.error, /Minimum stay is 2 nights/);

  const tooMany = calculateStayQuote(sampleHome, {
    start: "2027-03-10",
    end: "2027-03-14",
    adults: 8,
    refToday: "2026-12-28",
  });
  assert.equal(tooMany.ready, false);
  assert.match(tooMany.error, /up to 6 guests/);
});

test("calculateStayQuote picks monthly discount over weekly when stay >= 28 nights", () => {
  const quote = calculateStayQuote(sampleHome, {
    start: "2027-02-01",
    end: "2027-03-03",
    adults: 2,
    refToday: "2026-12-28",
  });
  assert.equal(quote.ready, true);
  assert.equal(quote.length, 30);
  assert.equal(quote.discountPct, 25);
});

test("slugifyTitle deduplicates colliding slugs", () => {
  assert.equal(slugifyTitle("Casa Luna & Olive"), "casa-luna-olive");
  assert.equal(
    slugifyTitle("Casa Luna", ["casa-luna", "casa-luna-2"]),
    "casa-luna-3",
  );
});

test("validateListingDraft rejects incomplete drafts and accepts valid ones", () => {
  const bad = validateListingDraft({
    name: "Hi",
    location: "",
    copy: "Short",
    rate: 10,
    size: 5,
    max: 0,
    bedrooms: 0,
    bathrooms: 0,
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.location);
  assert.ok(bad.errors.copy);
  assert.ok(bad.errors.rate);
  assert.ok(bad.errors.size);
  assert.ok(bad.errors.max);

  const good = validateListingDraft(sampleHome);
  assert.equal(good.valid, true);
  assert.equal(Object.keys(good.errors).length, 0);
});

test("filterHomes filters by type, price, guests, and keyword", () => {
  const homes = [
    sampleHome,
    {
      ...sampleHome,
      slug: "pine-cabin",
      name: "Cedar Pine Cabin",
      type: "Cabin",
      location: "Dolomites, Italy",
      rate: 220,
      max: 4,
      amenities: ["Fireplace"],
    },
  ];
  assert.equal(filterHomes(homes, { type: "Cabin" }).length, 1);
  assert.equal(filterHomes(homes, { maxRate: 250 }).length, 1);
  assert.equal(filterHomes(homes, { minGuests: 5 }).length, 1);
  assert.equal(filterHomes(homes, { query: "dolomites" }).length, 1);
  assert.equal(filterHomes(homes, { query: "fireplace" }).length, 1);
});
