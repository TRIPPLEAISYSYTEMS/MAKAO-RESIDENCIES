import React, { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Save } from "./Itinerary";
import { Action, Photo, Viewer, Controls, num } from "./ui";
import { euro } from "./data";
import { useStore } from "./store";
import {
  calculateStayQuote,
  filterHomes,
  plus,
  today,
} from "./utils/pricing";
import { HouseTour3D } from "./components/HouseTour3D";

const FILTER_TYPES = ["All", "Villa", "Loft", "Cabin", "Townhouse", "BnB Suite"];

export function HomesDirectory() {
  const { homes } = useStore();
  const [type, setType] = useState("All");
  const [query, setQuery] = useState("");
  const [maxRate, setMaxRate] = useState(1000);
  const [minGuests, setMinGuests] = useState(0);

  const visible = useMemo(
    () => filterHomes(homes, { type, query, maxRate, minGuests }),
    [homes, type, query, maxRate, minGuests],
  );

  const [hovered, setHovered] = useState(homes[0]?.slug);
  const preview = visible.find((h) => h.slug === hovered) || visible[0];

  return (
    <div className="ed-page">
      <div className="ed-dir">
        <aside className="ed-dir-rail">
          <div>
            <div className="ed-folio">MAKAO</div>
            <div className="ed-folio">Houses &amp; BnBs</div>
          </div>

          <input
            type="search"
            className="dir-search-input"
            aria-label="Search houses by title, city, or amenity"
            placeholder="Search city, title, pool…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />

          <div className="ed-dir-filters" role="group" aria-label="Filter property type">
            {FILTER_TYPES.map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={type === f}
                onClick={() => setType(f)}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="dir-range-row">
            <label htmlFor="dir-max-rate">
              Max nightly rate: <strong>{euro(maxRate)}</strong>
            </label>
            <input
              id="dir-max-rate"
              type="range"
              min="150"
              max="2000"
              step="25"
              value={maxRate}
              onChange={(e) => setMaxRate(Number(e.target.value))}
            />
          </div>

          <div className="dir-range-row">
            <label htmlFor="dir-min-guests">Minimum guests</label>
            <select
              id="dir-min-guests"
              value={minGuests}
              onChange={(e) => setMinGuests(Number(e.target.value))}
              style={{
                border: 0,
                borderBottom: "1px solid var(--line)",
                padding: "6px 0",
                background: "transparent",
              }}
            >
              <option value={0}>Any capacity</option>
              <option value={2}>2+ guests</option>
              <option value={4}>4+ guests</option>
              <option value={6}>6+ guests</option>
            </select>
          </div>

          <div className="ed-actions" style={{ marginTop: 12 }}>
            <Action solid to="/post">
              Post a home
            </Action>
            <Link className="label action" to="/tour">
              3D Studio
            </Link>
          </div>

          {preview && (
            <Link to={preview.url} className="ed-dir-preview">
              <Photo
                key={preview.slug}
                id={preview.photos[0]}
                alt={preview.captions?.[0] || preview.name}
                eager
              />
              <figcaption>
                {num(preview.i + 1)} · {preview.name} — {preview.location}
              </figcaption>
            </Link>
          )}
        </aside>

        <section className="ed-dir-list" aria-label="Houses and BnBs directory">
          {visible.length === 0 ? (
            <div style={{ padding: "48px 0" }}>
              <h2 className="ed-h2">No matching homes</h2>
              <p style={{ color: "var(--olive)", marginTop: 12 }}>
                Try widening your nightly budget or clearing the search filter.
              </p>
              <div className="ed-actions">
                <Action
                  onClick={() => {
                    setType("All");
                    setQuery("");
                    setMaxRate(2000);
                    setMinGuests(0);
                  }}
                >
                  Reset filters
                </Action>
              </div>
            </div>
          ) : (
            visible.map((h) => (
              <Link
                key={h.slug}
                to={h.url}
                className="ed-dir-row"
                onMouseEnter={() => setHovered(h.slug)}
                onFocus={() => setHovered(h.slug)}
              >
                <div className="dir-thumb-strip">
                  <Photo
                    id={h.photos[0]}
                    alt={h.captions?.[0] || h.name}
                  />
                  <div>
                    <span className="ed-dir-name">{h.name}</span>
                    <span className="ed-dir-sub">
                      {h.type} · {h.location} · {h.size} m² · {h.bedrooms} bd · Up to{" "}
                      {h.max} · 3D Tour
                    </span>
                  </div>
                </div>
                <div className="ed-dir-row-meta">
                  <span className="ed-dir-price">{euro(h.rate)}</span>
                  <span className="ed-dir-index">{num(h.i + 1)}</span>
                </div>
              </Link>
            ))
          )}
        </section>
      </div>
    </div>
  );
}

export function HomeDetail({ slugOverride }) {
  const params = useParams();
  const navigate = useNavigate();
  const { homes, getHomeBySlug, deleteListing } = useStore();
  const slug = slugOverride || params.slug;
  const h = getHomeBySlug(slug);

  const [photoIdx, setPhotoIdx] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [arrival, setArrival] = useState(() => plus(today(), 7));
  const [departure, setDeparture] = useState(() => plus(today(), 10));
  const [adults, setAdults] = useState(2);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!h) {
    return (
      <div className="ed-page">
        <section className="ed-band">
          <h1 className="ed-display">Listing not found</h1>
          <p style={{ color: "var(--olive)", marginTop: 16 }}>
            This house may have been removed or the link is outdated.
          </p>
          <div className="ed-actions">
            <Action solid to="/homes">
              Browse all homes
            </Action>
          </div>
        </section>
      </div>
    );
  }

  const photos = h.photos?.length ? h.photos : ["villa"];
  const captions = h.captions?.length
    ? h.captions
    : photos.map((_, i) => `${h.name} — view ${i + 1}`);
  const safePhotoIdx = photoIdx % photos.length;

  const quote = calculateStayQuote(h, {
    start: arrival,
    end: departure,
    adults: Math.min(adults, h.max),
  });

  const q = new URLSearchParams({
    home: h.slug,
    in: arrival,
    out: departure,
    adults: String(Math.min(adults, h.max)),
  });

  const related = homes.filter((x) => x.slug !== h.slug).slice(0, 3);

  function handleDelete() {
    deleteListing(h.slug);
    navigate("/homes");
  }

  return (
    <div className="ed-page">
      {/* Spread 2: Numbered Property Feature */}
      <section className="ed-band ed-room-stage">
        <div className="ed-s2-head">
          <div className="ed-folio-sm">
            <Link to="/homes">Houses &amp; BnBs</Link>
            <br />
            {h.type} · {h.location}
          </div>
          <div className="ed-s2-title">
            <h1 className="ed-display">{h.name}</h1>
          </div>
          <div className="ed-num">{num(h.i + 1)}</div>
        </div>

        <div className="ed-meta">
          <span>
            Floor area<strong>{h.size} m²</strong>
          </span>
          <span>
            Capacity<strong>Up to {h.max} guests · {h.bedrooms} bd</strong>
          </span>
          <span>
            Nightly base<strong>{euro(h.rate)} / night</strong>
          </span>
          <span>
            Cleaning &amp; fee<strong>{euro(h.cleaningFee ?? 0)} · {h.serviceFeePct ?? 8}%</strong>
          </span>
        </div>

        <div className="ed-s2-stage">
          <div className="ed-s2-inset">
            <button
              type="button"
              aria-label={`View ${captions[1 % captions.length]}`}
              onClick={() => {
                setPhotoIdx(1 % photos.length);
                setViewerOpen(true);
              }}
            >
              <Photo id={photos[1 % photos.length]} alt={captions[1 % captions.length]} />
            </button>
          </div>

          <div className="ed-s2-copy ed-copy">
            <p>{h.line}</p>
            <p>{h.copy}</p>
            <p>
              Hosted by {h.host || "MAKAO Host"} · {h.beds || `${h.bedrooms} bedrooms`}
            </p>
            <div className="ed-actions">
              <Action solid to="#pricing-calc">
                Check pricing
              </Action>
              <Action to={`/tour?home=${h.slug}`}>Full 3D tour</Action>
              <Save id={h.slug} />
            </div>

            {!h.curated && (
              <div className="ed-actions" style={{ marginTop: 14 }}>
                <Link className="label action" to={`/post?edit=${h.slug}`}>
                  Edit listing
                </Link>
                {confirmDelete ? (
                  <>
                    <button
                      type="button"
                      className="label action solid"
                      onClick={handleDelete}
                    >
                      Confirm delete
                    </button>
                    <button
                      type="button"
                      className="label action"
                      onClick={() => setConfirmDelete(false)}
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="label action"
                    onClick={() => setConfirmDelete(true)}
                  >
                    Delete
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="ed-s2-hero">
            <section className="roomshow">
              <button
                type="button"
                className="openpic"
                aria-label="Open full-screen photographs"
                onClick={() => setViewerOpen(true)}
              >
                <Photo
                  key={safePhotoIdx}
                  id={photos[safePhotoIdx]}
                  alt={captions[safePhotoIdx]}
                  eager
                />
              </button>
              <div className="row">
                <button
                  type="button"
                  onClick={() => setViewerOpen(true)}
                  className="label"
                >
                  ＋ Open gallery
                </button>
                <Controls
                  i={safePhotoIdx}
                  count={photos.length}
                  change={setPhotoIdx}
                />
              </div>
            </section>
          </div>
        </div>
      </section>

      {/* Interactive 3D House Interior Tour */}
      <section className="ed-band" aria-label="Interactive 3D house walkthrough">
        <div className="ed-s3-head">
          <div className="ed-folio-sm">Spatial preview</div>
          <h2 className="ed-h2">Explore inside in 3D</h2>
          <div className="ed-folio-sm">
            <Link to={`/tour?home=${h.slug}`}>Open full screen ↗</Link>
          </div>
        </div>

        <HouseTour3D
          homeName={h.name}
          preset={h.tourPreset || "villa"}
          initialFinish={h.finish || "oak-linen"}
          initialView="dollhouse"
          compact
        />
      </section>

      {/* Amenities & Details */}
      <section className="ed-band">
        <div className="ed-s3-head">
          <div className="ed-folio-sm">Appointments</div>
          <h2 className="ed-h2">Architecture &amp; amenities</h2>
          <div className="ed-folio-sm">{h.bathrooms} bathrooms</div>
        </div>
        <div className="ed-s3-top">
          <div className="ed-s3-wide">
            <button
              type="button"
              style={{ width: "100%", display: "block" }}
              onClick={() => {
                setPhotoIdx(2 % photos.length);
                setViewerOpen(true);
              }}
            >
              <Photo
                id={photos[2 % photos.length]}
                alt={captions[2 % captions.length]}
              />
            </button>
          </div>
          <div className="ed-s3-col1">
            <ul className="ed-room-list">
              {(h.amenities || []).slice(0, 4).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="ed-s3-col2">
            <ul className="ed-room-list">
              {[
                ...(h.amenities || []).slice(4, 7),
                `Minimum stay: ${h.minNights || 1} ${h.minNights === 1 ? "night" : "nights"}`,
              ].map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Upfront Pricing Breakdown Calculator */}
      <section id="pricing-calc" className="ed-band">
        <div className="calc-panel">
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <span className="label" style={{ color: "var(--olive)" }}>
              From {euro(h.rate)} / night
            </span>
            <h2 className="ed-h2" style={{ margin: 0 }}>
              Stay pricing for {h.name}
            </h2>
            <p style={{ fontSize: 14, color: "var(--olive)", margin: 0 }}>
              Weekend adjustment +{euro(h.weekendSurcharge ?? 45)} (Fri–Sat) · Peak Jun–Sep +{euro(h.peakSurcharge ?? 80)} · Weekly −{h.weeklyDiscount ?? 10}% · Monthly −{h.monthlyDiscount ?? 20}%.
            </p>
            <div className="post-row-3">
              <label>
                Check-in
                <input
                  type="date"
                  min={today()}
                  value={arrival}
                  onChange={(e) => {
                    const next = e.target.value;
                    setArrival(next);
                    if (departure <= next) setDeparture(plus(next, Math.max(2, h.minNights || 1)));
                  }}
                />
              </label>
              <label>
                Check-out
                <input
                  type="date"
                  min={plus(arrival, 1)}
                  value={departure}
                  onChange={(e) => setDeparture(e.target.value)}
                />
              </label>
              <label>
                Guests
                <select
                  value={Math.min(adults, h.max)}
                  onChange={(e) => setAdults(Number(e.target.value))}
                >
                  {Array.from({ length: h.max }, (_, idx) => idx + 1).map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? "guest" : "guests"}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="calc-summary" aria-live="polite">
            <span className="label" style={{ color: "var(--vermilion)" }}>
              Itemized breakdown
            </span>
            {quote.ready ? (
              <>
                <div className="row">
                  <span>
                    {quote.length} {quote.length === 1 ? "night" : "nights"}
                  </span>
                  <span>{euro(quote.baseSubtotal)}</span>
                </div>
                {quote.discountAmount > 0 && (
                  <div className="row" style={{ color: "var(--olive)" }}>
                    <span>{quote.discountLabel}</span>
                    <span>−{euro(quote.discountAmount)}</span>
                  </div>
                )}
                <div className="row">
                  <span>Cleaning fee</span>
                  <span>{euro(quote.cleaningFee)}</span>
                </div>
                <div className="row">
                  <span>Service fee ({quote.serviceFeePct}%)</span>
                  <span>{euro(quote.serviceFee)}</span>
                </div>
                <div
                  className="row"
                  style={{
                    borderTop: "2px solid var(--ink)",
                    paddingTop: 10,
                    marginTop: 6,
                    fontSize: 22,
                    fontWeight: 600,
                  }}
                >
                  <span>Total</span>
                  <span>{euro(quote.total)}</span>
                </div>
                <div className="ed-actions" style={{ marginTop: 14 }}>
                  <Action solid to={`/reservations?${q}&step=1`}>
                    Reserve stay
                  </Action>
                </div>
              </>
            ) : (
              <p role="alert" style={{ color: "var(--vermilion)" }}>
                {quote.error || "Select arrival and departure dates."}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* More listings */}
      <section className="ed-band">
        <div className="ed-dir">
          <div className="ed-dir-rail" style={{ position: "static" }}>
            <div className="ed-folio">More homes</div>
            <div className="ed-actions">
              <Action to="/homes">All {homes.length} listings</Action>
            </div>
          </div>
          <div className="ed-dir-list">
            {related.map((other) => (
              <Link key={other.slug} to={other.url} className="ed-dir-row">
                <div>
                  <span className="ed-dir-name">{other.name}</span>
                  <span className="ed-dir-sub">
                    {other.type} · {other.location} · {other.size} m² · From{" "}
                    {euro(other.rate)} a night
                  </span>
                </div>
                <span className="ed-dir-index">{num(other.i + 1)}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {viewerOpen && (
        <Viewer
          photos={photos}
          captions={captions}
          index={safePhotoIdx}
          close={() => setViewerOpen(false)}
        />
      )}
    </div>
  );
}

// Legacy exports kept so any old imports don't break
export const Rooms = HomesDirectory;
export const Room = ({ r }) => <HomeDetail slugOverride={r?.slug} />;
