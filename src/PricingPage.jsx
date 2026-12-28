import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "./store";
import { euro, extras, hostTiers } from "./data";
import { calculateStayQuote, plus, today } from "./utils/pricing";
import { Action } from "./ui";

export function PricingPage() {
  const { homes } = useStore();
  const [slug, setSlug] = useState(homes[0]?.slug || "");
  const [start, setStart] = useState(() => plus(today(), 10));
  const [end, setEnd] = useState(() => plus(today(), 14));
  const [adults, setAdults] = useState(2);
  const [pickedAddons, setPickedAddons] = useState([]);
  const [sortBy, setSortBy] = useState("rate");
  const [sortDir, setSortDir] = useState("asc");

  const home = homes.find((h) => h.slug === slug) || homes[0];
  const selectedExtras = extras.filter((e) => pickedAddons.includes(e.id));

  const quote = useMemo(
    () =>
      calculateStayQuote(home, {
        start,
        end,
        adults,
        addons: selectedExtras,
      }),
    [home, start, end, adults, selectedExtras],
  );

  const sortedHomes = useMemo(() => {
    const dir = sortDir === "asc" ? 1 : -1;
    return [...homes].sort((a, b) => (Number(a[sortBy]) - Number(b[sortBy])) * dir);
  }, [homes, sortBy, sortDir]);

  function toggleSort(field) {
    if (sortBy === field) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortBy(field);
      setSortDir("asc");
    }
  }

  function toggleAddon(id) {
    setPickedAddons((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  const bookingUrl = home
    ? `/reservations?home=${home.slug}&in=${start}&out=${end}&adults=${adults}${pickedAddons.map((id) => `&add=${id}`).join("")}`
    : "/reservations";

  return (
    <div className="ed-page">
      <section className="ed-band">
        <div className="ed-s2-head">
          <div className="ed-folio-sm">
            Transparent Rates
            <br />
            Guests &amp; Hosts
          </div>
          <div className="ed-s2-title">
            <h1 className="ed-display">Pricing &amp; fees</h1>
          </div>
          <div className="ed-num">{String(homes.length).padStart(2, "0")}</div>
        </div>

        <div className="ed-meta">
          <span>
            Guest fee<strong>8% service · Upfront</strong>
          </span>
          <span>
            Weekly stays<strong>10%–15% automatic</strong>
          </span>
          <span>
            Monthly stays<strong>18%–24% automatic</strong>
          </span>
          <span>
            Host plans<strong>€0 to start listing</strong>
          </span>
        </div>

        {/* Interactive Stay Cost Estimator */}
        <div className="calc-panel" aria-label="Stay cost estimator">
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <h2 className="ed-h2" style={{ margin: 0 }}>
              Stay cost estimator
            </h2>
            <p style={{ fontSize: 15, color: "var(--olive)", margin: 0 }}>
              Compare nightly adjustments, weekend rates (Fri–Sat), peak summer months (Jun–Sep), cleaning, and service fees before you reserve.
            </p>

            <div className="post-row-2">
              <label>
                Property
                <select
                  className="tour-select"
                  style={{ borderRadius: 0, width: "100%", paddingLeft: 10 }}
                  value={home?.slug || ""}
                  onChange={(e) => setSlug(e.target.value)}
                >
                  {homes.map((h) => (
                    <option key={h.slug} value={h.slug}>
                      {h.name} ({euro(h.rate)}/nt)
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Guests (max {home?.max || 6})
                <select
                  className="tour-select"
                  style={{ borderRadius: 0, width: "100%", paddingLeft: 10 }}
                  value={adults}
                  onChange={(e) => setAdults(Number(e.target.value))}
                >
                  {Array.from({ length: home?.max || 6 }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? "guest" : "guests"}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="post-row-2">
              <label>
                Check-in
                <input
                  type="date"
                  min={today()}
                  value={start}
                  onChange={(e) => {
                    const nextStart = e.target.value;
                    setStart(nextStart);
                    if (end <= nextStart) setEnd(plus(nextStart, home?.minNights || 2));
                  }}
                />
              </label>
              <label>
                Check-out
                <input
                  type="date"
                  min={plus(start, 1)}
                  value={end}
                  onChange={(e) => setEnd(e.target.value)}
                />
              </label>
            </div>

            <div>
              <div className="label" style={{ color: "var(--olive)", marginBottom: 8 }}>
                Optional add-ons
              </div>
              <div className="amenity-grid" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
                {extras.slice(0, 4).map((x) => (
                  <button
                    key={x.id}
                    type="button"
                    className="amenity-toggle"
                    aria-pressed={pickedAddons.includes(x.id)}
                    onClick={() => toggleAddon(x.id)}
                  >
                    {pickedAddons.includes(x.id) ? "✓ " : "+ "}
                    {x.title} ({euro(x.price)})
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="calc-summary" aria-live="polite">
            <span className="label" style={{ color: "var(--vermilion)" }}>
              Itemized quote
            </span>
            <h3 style={{ margin: "0 0 8px", fontSize: 28 }}>{home?.name}</h3>
            {quote.ready ? (
              <>
                <div className="row">
                  <span>
                    {quote.length} {quote.length === 1 ? "night" : "nights"} subtotal
                  </span>
                  <span>{euro(quote.baseSubtotal)}</span>
                </div>
                <div className="row" style={{ fontSize: 13, color: "var(--olive)" }}>
                  <span>Average nightly (after discount)</span>
                  <span>{euro(quote.averagePerNight)} / nt</span>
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
                {selectedExtras.map((x) => (
                  <div className="row" key={x.id}>
                    <span>{x.title}</span>
                    <span>{euro(x.price)}</span>
                  </div>
                ))}
                <div
                  className="row"
                  style={{
                    borderTop: "2px solid var(--ink)",
                    paddingTop: 12,
                    marginTop: 8,
                    fontSize: 22,
                    fontWeight: 600,
                  }}
                >
                  <span>Total</span>
                  <span>{euro(quote.total)}</span>
                </div>
                <div className="ed-actions" style={{ marginTop: 14 }}>
                  <Action solid to={bookingUrl}>
                    Continue to booking
                  </Action>
                  <Link className="label action" to={`/tour?home=${home.slug}`}>
                    3D Tour
                  </Link>
                </div>
              </>
            ) : (
              <p role="alert" style={{ color: "var(--vermilion)", marginTop: 8 }}>
                {quote.error || "Pick check-in and check-out dates to see your total."}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Host Plans */}
      <section className="ed-band">
        <div className="ed-s3-head">
          <div className="ed-folio-sm">For Homeowners</div>
          <h2 className="ed-h2">Host membership tiers</h2>
          <div className="ed-folio-sm">Cancel anytime</div>
        </div>
        <div className="pricing-tiers">
          {hostTiers.map((tier) => (
            <article className="tier-card" key={tier.id}>
              <div>
                <div className="label" style={{ color: "var(--olive)", marginBottom: 10 }}>
                  {tier.name}
                </div>
                <div className="tier-price">{tier.price}</div>
                <div style={{ fontSize: 13, color: "var(--vermilion)", marginTop: 6 }}>
                  {tier.cadence}
                </div>
                <p style={{ fontSize: 14, color: "var(--olive)", marginTop: 12 }}>
                  {tier.line}
                </p>
              </div>
              <ul className="tier-list">
                {tier.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              <Action to="/post" solid={tier.id === "featured"}>
                List with {tier.name.split(" ")[0]}
              </Action>
            </article>
          ))}
        </div>
      </section>

      {/* Sortable Rate Comparison Table */}
      <section className="ed-band">
        <div className="ed-s3-head">
          <div className="ed-folio-sm">Directory Ledger</div>
          <h2 className="ed-h2">Compare house rates</h2>
          <div className="ed-folio-sm">{homes.length} listings</div>
        </div>
        <div className="rate-table-wrap">
          <table className="rate-table">
            <thead>
              <tr>
                <th>Property</th>
                <th>Type</th>
                <th>
                  <button type="button" onClick={() => toggleSort("rate")}>
                    Base rate {sortBy === "rate" ? (sortDir === "asc" ? "↑" : "↓") : ""}
                  </button>
                </th>
                <th>Weekend +</th>
                <th>
                  <button type="button" onClick={() => toggleSort("cleaningFee")}>
                    Cleaning {sortBy === "cleaningFee" ? (sortDir === "asc" ? "↑" : "↓") : ""}
                  </button>
                </th>
                <th>
                  <button type="button" onClick={() => toggleSort("size")}>
                    Area {sortBy === "size" ? (sortDir === "asc" ? "↑" : "↓") : ""}
                  </button>
                </th>
                <th>
                  <button type="button" onClick={() => toggleSort("max")}>
                    Guests {sortBy === "max" ? (sortDir === "asc" ? "↑" : "↓") : ""}
                  </button>
                </th>
                <th>3D</th>
              </tr>
            </thead>
            <tbody>
              {sortedHomes.map((h) => (
                <tr key={h.slug}>
                  <td>
                    <Link to={h.url} style={{ fontWeight: 600 }}>
                      {h.name}
                    </Link>
                    <div style={{ fontSize: 12, color: "var(--olive)" }}>{h.location}</div>
                  </td>
                  <td>{h.type}</td>
                  <td>{euro(h.rate)} / nt</td>
                  <td>+{euro(h.weekendSurcharge ?? 45)}</td>
                  <td>{euro(h.cleaningFee ?? 0)}</td>
                  <td>{h.size} m²</td>
                  <td>{h.max}</td>
                  <td>
                    <Link className="text" to={`/tour?home=${h.slug}`}>
                      Explore →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
