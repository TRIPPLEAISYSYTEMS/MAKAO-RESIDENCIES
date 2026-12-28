import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams, useLocation, Link } from "react-router-dom";
import { VisitSummary } from "./Itinerary";
import { euro, extras, offers } from "./data";
import { useStore } from "./store";
import {
  calculateStayQuote,
  formatDate,
  iso,
  isValidFutureDate,
  nightsBetween,
  plus,
  today,
} from "./utils/pricing";
import { Arrow, Action, Photo } from "./ui";

function Calendar({ start, end, length, update }) {
  const [month, show] = useState(
    () => (start || today()).slice(0, 7) + "-01",
  );
  const shift = (n) => {
    const d = new Date(month);
    d.setUTCMonth(d.getUTCMonth() + n);
    return iso(d);
  };
  const last = plus(today(), 730);
  const first = today();
  const offset = (new Date(month).getUTCDay() + 6) % 7;
  const choose = (d) =>
    !start || end || d <= start
      ? update({ in: d, out: "", step: "" })
      : update({ out: d, step: "" });

  return (
    <div className="calendar">
      <div className="row">
        <button
          type="button"
          disabled={month <= first}
          aria-label="Earlier month"
          onClick={() => show(shift(-1))}
        >
          <Arrow deg={180} />
        </button>
        <h3 aria-live="polite">
          {formatDate(month, { month: "long", year: "numeric" })}
        </h3>
        <button
          type="button"
          disabled={shift(1) > last}
          aria-label="Following month"
          onClick={() => show(shift(1))}
        >
          <Arrow />
        </button>
      </div>
      <div className="days">
        {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((v) => (
          <span key={v}>{v}</span>
        ))}
        {Array.from({ length: nightsBetween(month, shift(1)) }, (_, i) => {
          const d = plus(month, i);
          return (
            <button
              key={d}
              type="button"
              style={i === 0 ? { gridColumn: offset + 1 } : {}}
              disabled={
                d < first || d > last || (d === last && (!start || !!end))
              }
              aria-label={formatDate(d)}
              aria-pressed={d === start || d === end}
              className={d > start && d < end ? "between" : ""}
              onClick={() => choose(d)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      <div className="row">
        <small aria-live="polite">
          {!start
            ? "Pick arrival date"
            : !end
              ? "Pick departure date"
              : length + " night" + (length === 1 ? "" : "s")}
        </small>
        <button
          type="button"
          className="text"
          onClick={() => update({ in: "", out: "" })}
        >
          Reset dates
        </button>
      </div>
    </div>
  );
}

function Counter({ label, value, min, limit, set }) {
  return (
    <div className="row counter">
      <span>{label}</span>
      <button
        type="button"
        aria-label={"Decrease " + label}
        onClick={() => set(value - 1)}
        disabled={value <= min}
      >
        −
      </button>
      {value}
      <button
        type="button"
        aria-label={"Increase " + label}
        disabled={value >= limit}
        onClick={() => set(value + 1)}
      >
        +
      </button>
    </div>
  );
}

function Party({ adults, kids, update }) {
  return (
    <div className="party">
      <h3>Travellers</h3>
      <Counter
        label="Adults"
        min={1}
        limit={12 - kids}
        value={adults}
        set={(v) => update({ adults: String(v) })}
      />
      <Counter
        label="Children"
        min={0}
        limit={12 - adults}
        value={kids}
        set={(v) => update({ kids: String(v) })}
      />
    </div>
  );
}

export function Booking() {
  const { homes, bookings, recordBooking } = useStore();
  const [q, change] = useSearchParams();
  const [details, setDetails] = useState({ name: "", email: "" });
  const receipt = useLocation().state?.receipt;

  const refToday = today();
  const rawStart = q.get("in") || "";
  const rawEnd = q.get("out") || "";
  const start = isValidFutureDate(rawStart, refToday) ? rawStart : "";
  const end =
    start && isValidFutureDate(rawEnd, refToday) && rawEnd > start ? rawEnd : "";
  const length = end ? nightsBetween(start, end) : 0;

  const adults = Math.min(12, Math.max(1, Number(q.get("adults")) || 2));
  const kids = Math.min(12 - adults, Math.max(0, Number(q.get("kids")) || 0));
  const guests = adults + kids;

  const offer = offers.find((o) => o.id === q.get("offer")) || null;
  const homeParam = q.get("home") || q.get("room");
  const selectedHome = homes.find((h) => h.slug === homeParam) || null;
  const addonIds = q.getAll("add");
  const selectedExtras = extras.filter((x) => addonIds.includes(x.id));

  const minReq = offer?.min || 1;
  const ready = Boolean(start && end && length >= minReq && length <= 90 && guests >= 1);

  const options = useMemo(() => {
    return homes.map((h) => {
      const quote = calculateStayQuote(h, {
        start,
        end,
        adults,
        kids,
        addons: selectedExtras,
        offer,
        refToday,
      });
      return { ...h, quote };
    });
  }, [homes, start, end, adults, kids, selectedExtras, offer, refToday]);

  const activeHomeOpt =
    options.find((o) => o.slug === selectedHome?.slug) || null;
  const maxStage = !ready
    ? 0
    : !activeHomeOpt?.quote?.available
      ? 1
      : receipt
        ? 4
        : 3;
  const requested = Number(q.get("step"));
  const stage =
    Number.isInteger(requested) && requested > 0
      ? Math.min(maxStage, requested)
      : 0;

  const update = (values, replace = true) => {
    const p = new URLSearchParams(q);
    for (const [k, v] of Object.entries(values)) {
      p.delete(k);
      if (Array.isArray(v)) v.forEach((id) => p.append(k, id));
      else if (v) p.set(k, v);
    }
    change(p, { replace });
  };

  function go(n, values = {}) {
    update({ ...values, step: String(n) }, false);
  }

  useEffect(() => {
    window.scrollTo(0, 0);
    document.querySelector(".booking h1")?.focus({ preventScroll: true });
  }, [stage]);

  function toggleAddon(id) {
    const next = addonIds.includes(id)
      ? addonIds.filter((x) => x !== id)
      : [...addonIds, id];
    update({ add: next });
  }

  function confirm(e) {
    e.preventDefault();
    if (!details.name.trim() || !ready || !activeHomeOpt?.quote?.available || receipt)
      return;
    const code = "DM–" + crypto.randomUUID().slice(0, 8).toUpperCase();
    recordBooking({
      code,
      homeSlug: activeHomeOpt.slug,
      homeName: activeHomeOpt.name,
      start,
      end,
      length,
      guests,
      guestName: details.name.trim(),
      total: activeHomeOpt.quote.total,
    });
    const complete = new URLSearchParams(q);
    complete.set("step", "4");
    change(complete, { replace: true, state: { receipt: code } });
  }

  const orderedOptions = activeHomeOpt
    ? [activeHomeOpt, ...options.filter((o) => o.slug !== activeHomeOpt.slug)]
    : options;
  const party =
    adults +
    " adult" +
    (adults > 1 ? "s" : "") +
    (kids ? " · " + kids + (kids === 1 ? " child" : " children") : "");
  const activeQuote = activeHomeOpt?.quote;

  return (
    <section className="booking" data-stage={stage}>
      <div className="ed-s2-head">
        <div className="ed-folio-sm">
          Book a stay
          <br />
          MAKAO
        </div>
        <div className="ed-s2-title">
          <h1 className="ed-display" tabIndex={-1}>
            {
              [
                "Shape your stay",
                "Pick your home",
                "Add experiences",
                "Confirm booking",
                details.name
                  ? "Booked, " + details.name.trim().split(" ")[0]
                  : "Booking saved",
              ][stage]
            }
          </h1>
        </div>
        <div className="ed-num">{String(stage + 1).padStart(2, "0")}</div>
      </div>

      <div className="ed-meta">
        <span>
          Step<strong>{stage + 1} of 5</strong>
        </span>
        <span>
          Guests<strong>{party}</strong>
        </span>
        <span>
          Dates
          <strong>
            {start && end ? formatDate(start) + " – " + formatDate(end) : "Select dates"}
          </strong>
        </span>
        <span>
          Total
          <strong>{activeQuote?.ready ? euro(activeQuote.total) : "Preview"}</strong>
        </span>
      </div>

      {stage < 4 && (
        <nav>
          {["Dates", "Homes", "Add-ons", "Summary"].map((title, i) => (
            <button
              type="button"
              className="label"
              key={title}
              aria-current={stage === i ? "step" : undefined}
              disabled={i >= stage}
              onClick={() => go(i)}
            >
              {i + 1}. {title}
            </button>
          ))}
        </nav>
      )}

      <div className="bookgrid">
        <div>
          {stage === 0 && (
            <>
              {offer && (
                <div className="offer">
                  <div className="row">
                    <h3>{offer.name}</h3>
                    <button
                      type="button"
                      className="text"
                      onClick={() => update({ offer: "" })}
                    >
                      Clear
                    </button>
                  </div>
                  <p>{offer.copy}</p>
                </div>
              )}
              <div className="datepair">
                {[start, end].map((d, i) => (
                  <div key={i}>
                    <span className="label">{i ? "Check-out" : "Check-in"}</span>
                    {d ? formatDate(d) : "Choose date"}
                  </div>
                ))}
              </div>
              <Calendar
                start={start}
                end={end}
                length={length}
                update={update}
              />
              {end && !ready && (
                <p role="alert">
                  {length > 90
                    ? "Stays may run up to 90 nights."
                    : `This offer requires at least ${minReq} nights.`}
                </p>
              )}
              <div className="mobileParty">
                <Party adults={adults} kids={kids} update={update} />
              </div>
              <Action solid disabled={!ready} onClick={() => go(1)}>
                See available homes
              </Action>
            </>
          )}

          {stage === 1 && (
            <>
              {activeHomeOpt && !activeHomeOpt.quote.available && (
                <p role="status">
                  {activeHomeOpt.name}: {activeHomeOpt.quote.error || "Adjust your dates or guests."}
                </p>
              )}
              {!orderedOptions.some((o) => o.quote.available) ? (
                <>
                  <h3>No homes match this party and date window</h3>
                  <p>
                    Try reducing guest count or selecting a longer stay to meet minimum-night rules.
                  </p>
                  <Action onClick={() => go(0)}>Adjust dates</Action>{" "}
                  <Action to="/homes">Browse all homes</Action>
                </>
              ) : (
                orderedOptions
                  .filter((o) => o.quote.available)
                  .map((o) => (
                    <article className="result" key={o.slug}>
                      <Link to={o.url}>
                        <Photo id={o.photos[0]} alt={o.name} />
                      </Link>
                      <div>
                        <h3>
                          <Link to={o.url}>{o.name}</Link>
                        </h3>
                        <small>
                          {o.type} · {o.location} · {o.size} m² · Up to {o.max} guests
                        </small>
                        <p>
                          <strong>{euro(o.quote.total)}</strong> total across {length}{" "}
                          {length === 1 ? "night" : "nights"} (incl. cleaning &amp; fees)
                        </p>
                        <div className="ed-actions" style={{ marginTop: 10 }}>
                          <Action onClick={() => go(2, { home: o.slug })}>
                            Choose home
                          </Action>
                          <Link className="label action" to={`/tour?home=${o.slug}`}>
                            3D Tour
                          </Link>
                        </div>
                      </div>
                    </article>
                  ))
              )}
            </>
          )}

          {stage === 2 && (
            <>
              <div className="row">
                <p>Optional additions, billed once per stay.</p>
                <Action onClick={() => go(3)}>Continue</Action>
              </div>
              {extras.map((x) => {
                const isGift = x.id === offer?.gift;
                const included = selectedExtras.some((s) => s.id === x.id);
                return (
                  <article className="result" key={x.id}>
                    <Photo id={x.pic} alt={x.title} />
                    <div>
                      <h3>{x.title}</h3>
                      <small>
                        {x.time} · {isGift ? "Included with offer" : euro(x.price)}
                      </small>
                      <p className="ed-extra-copy">{x.copy}</p>
                      {!isGift && (
                        <button
                          type="button"
                          className="text"
                          aria-pressed={included}
                          onClick={() => toggleAddon(x.id)}
                        >
                          {included ? "Remove" : "Include"}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
              <Action solid onClick={() => go(3)}>
                Review summary
              </Action>
            </>
          )}

          {stage === 3 && (
            <form onSubmit={confirm}>
              <h3>Guest details</h3>
              <p>
                Enter your details below to record this reservation locally in your browser. No real payment is charged.
              </p>
              <label>
                Guest name
                <input
                  required
                  autoComplete="off"
                  maxLength="70"
                  pattern=".*\S.*"
                  value={details.name}
                  onChange={(e) =>
                    setDetails({ ...details, name: e.target.value })
                  }
                />
              </label>
              <label>
                Email
                <input
                  type="email"
                  required
                  autoComplete="off"
                  value={details.email}
                  onChange={(e) =>
                    setDetails({ ...details, email: e.target.value })
                  }
                />
              </label>
              <p>
                Check-in from 3 pm · Check-out by 11 am. Free date adjustments up to seven days before arrival.
              </p>
              <Action solid type="submit">
                Confirm reservation
              </Action>
            </form>
          )}

          {stage === 4 && (
            <div className="receipt" role="status">
              <div
                aria-hidden="true"
                style={{
                  width: 56,
                  height: 56,
                  margin: "0 auto 18px",
                  borderRadius: "50%",
                  border: "1.5px solid var(--ink)",
                  display: "grid",
                  placeItems: "center",
                  fontSize: 24,
                }}
              >
                ✓
              </div>
              <h3>Reservation saved locally</h3>
              <p>Confirmation code {receipt}</p>
              <p>
                Saved in your browser history for {activeHomeOpt?.name}. No payment was processed and no external message was sent.
              </p>
              <button
                type="button"
                className="text"
                onClick={() => window.print()}
              >
                Print or save receipt
              </button>
              <div className="ed-actions" style={{ justifyContent: "center", marginTop: 22 }}>
                <Action to="/homes" solid>
                  Browse more homes
                </Action>
                <Action to="/">Back to MAKAO</Action>
              </div>
            </div>
          )}

          {stage === 0 && bookings.length > 0 && (
            <div className="ed-open-block" style={{ marginTop: 38 }}>
              <div className="ed-open-title">Recent local bookings</div>
              {bookings.slice(0, 3).map((b) => (
                <div className="row" key={b.code} style={{ fontSize: 13 }}>
                  <span>
                    <strong>{b.homeName}</strong> · {formatDate(b.start)} ({b.length} nt) · {b.code}
                  </span>
                  <strong>{euro(b.total)}</strong>
                </div>
              ))}
            </div>
          )}
        </div>

        <aside key={stage}>
          <VisitSummary q={q} length={length} />
          {stage === 0 ? (
            <>
              <div className="desktopParty">
                <Party adults={adults} kids={kids} update={update} />
              </div>
              <Photo
                id={selectedHome?.photos?.[0] || "villa"}
                alt={selectedHome?.name || "Selected property"}
              />
              {selectedHome && (
                <>
                  <h3>{selectedHome.name}</h3>
                  <p>
                    {selectedHome.location} · {selectedHome.size} m² · Up to{" "}
                    {selectedHome.max} guests
                    <br />
                    From {euro(selectedHome.rate)} / night
                  </p>
                </>
              )}
              <small>
                All cleaning fees, service charges, and weekly discounts are itemized upfront.
              </small>
            </>
          ) : (
            <>
              <div className="row">
                <h3>Stay summary</h3>
                {stage < 4 && (
                  <button
                    type="button"
                    className="text"
                    onClick={() => go(0)}
                  >
                    Change dates
                  </button>
                )}
              </div>
              <p>
                {formatDate(start)} – {formatDate(end)}
                <br />
                {party} · {length} {length === 1 ? "night" : "nights"}
              </p>
              {offer && <p>{offer.name}</p>}
              {stage >= 2 && activeHomeOpt && activeQuote?.ready && (
                <>
                  <Photo id={activeHomeOpt.photos[0]} alt={activeHomeOpt.name} />
                  <div className="row">
                    <span>{activeHomeOpt.name}</span>
                    <span>{euro(activeQuote.baseSubtotal)}</span>
                  </div>
                  {activeQuote.discountAmount > 0 && (
                    <div className="row" style={{ color: "var(--olive)" }}>
                      <span>{activeQuote.discountLabel}</span>
                      <span>−{euro(activeQuote.discountAmount)}</span>
                    </div>
                  )}
                  <div className="row">
                    <span>Cleaning fee</span>
                    <span>{euro(activeQuote.cleaningFee)}</span>
                  </div>
                  <div className="row">
                    <span>Service fee ({activeQuote.serviceFeePct}%)</span>
                    <span>{euro(activeQuote.serviceFee)}</span>
                  </div>
                  {selectedExtras.map((x) => (
                    <div className="row" key={x.id}>
                      <span>{x.title}</span>
                      <span>
                        {x.id === offer?.gift ? "Included" : euro(x.price)}
                      </span>
                    </div>
                  ))}
                  <h3 className="row total" aria-live="polite">
                    Total{" "}
                    <span key={activeQuote.total} className="figure-in">
                      {euro(activeQuote.total)}
                    </span>
                  </h3>
                  <small>Transparent pricing · No hidden checkout fees</small>
                </>
              )}
            </>
          )}
        </aside>
      </div>
    </section>
  );
}
