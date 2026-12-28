import React, { createContext, useContext, useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { extras, guides, euro } from "./data";
import { useStore } from "./store";
import { Action, Arrow, Photo } from "./ui";

const groups = ["Stay", "Add-ons", "Guides"];
const context = createContext();
const storageKey = "dimora.saved.v1";

function loadSaved(validIds) {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved)) {
      return saved.filter(
        (v, i) =>
          v &&
          validIds.has(v.id) &&
          Number.isInteger(v.day) &&
          v.day > 0 &&
          v.day <= 30 &&
          saved.findIndex((s) => s?.id === v.id) === i,
      );
    }
  } catch {
    // ignore invalid JSON
  }
  return [];
}

export function Planner({ children }) {
  const { homes } = useStore();

  const choices = useMemo(
    () => [
      ...homes.map((h) => ({
        id: h.slug,
        title: h.name,
        pic: h.photos?.[0] || "villa",
        url: h.url,
        group: "Stay",
        line: `${h.location} · from ${euro(h.rate)} / night`,
      })),
      ...extras.map((e) => ({
        ...e,
        group: "Add-ons",
        line: `${e.time} · ${euro(e.price)}`,
        url: "/experiences",
      })),
      ...guides.map((g) => ({
        ...g,
        id: g.slug,
        group: "Guides",
      })),
    ],
    [homes],
  );

  const byId = useMemo(() => {
    const m = new Map();
    choices.forEach((c) => m.set(c.id, c));
    return m;
  }, [choices]);

  const [items, set] = useState(() => loadSaved(new Set(choices.map((c) => c.id))));
  const [temporary, flag] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(items));
    } catch {
      flag(true);
    }
  }, [items]);

  const list = items
    .map((v, idx) => {
      const meta = byId.get(v.id);
      return meta ? { ...meta, ...v, idx } : null;
    })
    .filter(Boolean)
    .sort((a, b) =>
      a.group === "Stay" ? -1 : b.group === "Stay" ? 1 : a.day - b.day,
    );

  function toggle(id) {
    const target = byId.get(id);
    if (!target) return;
    if (items.some((v) => v.id === id)) {
      set(items.filter((v) => v.id !== id));
    } else {
      set([
        ...items.filter((v) => target.group !== "Stay" || byId.get(v.id)?.group !== "Stay"),
        { id, day: 1 },
      ]);
    }
  }

  function schedule(item, day) {
    set(items.map((c) => (c.id === item.id ? { ...c, day } : c)));
  }

  function move(a, b) {
    if (!a || !b) return;
    const copy = [...items];
    [copy[a.idx], copy[b.idx]] = [copy[b.idx], copy[a.idx]];
    set(copy);
  }

  return (
    <context.Provider value={{ choices, byId, list, toggle, schedule, move, temporary }}>
      {children}
    </context.Provider>
  );
}

function Ribbon({ filled }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 22 26"
      width="18"
      height="22"
      stroke="currentColor"
      strokeWidth="1.45"
      fill={filled ? "currentColor" : "none"}
    >
      <path d="M4 2h14v21l-7-5-7 5Z" />
    </svg>
  );
}

export function PlannerLink() {
  const { list } = useContext(context);
  return (
    <Link
      to="/itinerary"
      aria-label={"Saved homes, " + list.length + " saved"}
      className="label mydays"
      title="Saved homes"
    >
      <Ribbon filled={!!list.length} />
      <span>Saved</span>
      {list.length > 0 && <b>{list.length}</b>}
    </Link>
  );
}

export function Save({ id, compact = false }) {
  const { byId, list, toggle } = useContext(context);
  const item = byId.get(id);
  if (!item) return null;
  const saved = list.some((v) => v.id === id);
  const replace =
    !saved && item.group === "Stay" && list.some((v) => v.group === "Stay");
  return (
    <button
      type="button"
      className={"save " + (compact ? "compact" : "")}
      aria-pressed={saved}
      aria-label={
        (saved ? "Remove " : replace ? "Swap saved home for " : "Save ") +
        item.title
      }
      onClick={() => toggle(id)}
    >
      <Ribbon filled={saved} />
      {!compact &&
        (saved
          ? "Saved"
          : replace
            ? "Swap saved home"
            : "Save home")}
    </button>
  );
}

export function Itinerary() {
  const { choices, list, schedule, move, temporary } = useContext(context);
  const [busy, working] = useState(false);
  const [failed, warn] = useState(false);

  const qs = new URLSearchParams({ plan: "1" });
  for (const c of list) {
    qs.append(c.group === "Stay" ? "home" : c.price ? "add" : "visit", c.id);
  }
  const amount = list.reduce((s, v) => s + (v.price || 0), 0);

  async function download() {
    working(true);
    warn(false);
    try {
      const { makePDF } = await import("./postcard");
      await makePDF(list);
    } catch {
      warn(true);
    } finally {
      working(false);
    }
  }

  return (
    <section className="itinerary">
      <div className="ed-s2-head">
        <div className="ed-folio-sm">
          MAKAO
          <br />
          Shortlist
        </div>
        <div className="ed-s2-title">
          <h1 className="ed-display">Saved homes</h1>
        </div>
        <div className="ed-num">{String(list.length).padStart(2, "0")}</div>
      </div>
      <div className="ed-meta">
        <span>
          Saved entries<strong>{list.length} selected</strong>
        </span>
        <span>
          Add-ons subtotal<strong>{euro(amount)}</strong>
        </span>
        <span>
          Storage<strong>{temporary ? "Session only" : "Saved in browser"}</strong>
        </span>
        <span>
          Export<strong>PDF itinerary ready</strong>
        </span>
      </div>
      <div className="bookgrid">
        <div>
          {!list.length && (
            <div className="blank">
              <Photo id="courtyard" alt="MAKAO courtyard terrace" />
              <h3>Start building your shortlist</h3>
              <p>
                Tap the ribbon beside any house, add-on, or neighbourhood guide, or pick directly from the list opposite.
              </p>
              <div className="ed-actions" style={{ justifyContent: "center" }}>
                <Action solid to="/homes">
                  Browse houses
                </Action>
              </div>
            </div>
          )}
          {list.map((item, i) => (
            <React.Fragment key={item.id}>
              {(i === 0 ||
                list[i - 1]?.day !== item.day ||
                list[i - 1]?.group === "Stay") && (
                <h3>
                  {item.group === "Stay" ? "Selected home" : "Day " + item.day}
                </h3>
              )}
              <div className="planLine">
                <Link to={item.url}>
                  <Photo id={item.pic} alt={item.title} />
                </Link>
                <div>
                  <Link to={item.url}>
                    <h3>{item.title}</h3>
                  </Link>
                  <small>{item.line}</small>
                  {item.group !== "Stay" && (
                    <div className="arrange">
                      <select
                        aria-label={"Schedule day for " + item.title}
                        value={item.day}
                        onChange={(e) => schedule(item, +e.target.value)}
                      >
                        {Array.from({ length: 30 }, (_, j) => (
                          <option key={j} value={j + 1}>
                            Day {j + 1}
                          </option>
                        ))}
                      </select>
                      {[-1, 1].map((d) => (
                        <button
                          key={d}
                          type="button"
                          disabled={
                            list[i + d]?.day !== item.day ||
                            list[i + d]?.group === "Stay"
                          }
                          aria-label={
                            (d < 0 ? "Shift up " : "Shift down ") + item.title
                          }
                          onClick={() => move(item, list[i + d])}
                        >
                          <Arrow deg={d * 90} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <Save compact id={item.id} />
              </div>
            </React.Fragment>
          ))}
          {list.length > 0 && (
            <div className="export">
              <div className="row">
                <h3>Add-ons subtotal</h3>
                <h3>{euro(amount)}</h3>
              </div>
              <p>
                Carry your shortlisted house and selected add-ons straight into the booking calculator, or export a clean PDF summary.
              </p>
              <Action solid to={"/reservations?" + qs}>
                Carry to booking
              </Action>
              <button
                type="button"
                className="text"
                disabled={busy}
                onClick={download}
              >
                {busy ? "Building…" : "Save PDF shortlist"}
              </button>
              {failed && (
                <p role="alert">
                  Could not build the PDF.{" "}
                  <button
                    type="button"
                    className="text"
                    onClick={() => window.print()}
                  >
                    Print this sheet
                  </button>
                </p>
              )}
            </div>
          )}
        </div>
        <aside>
          <h3>Collect listings &amp; notes</h3>
          <p>Tap a ribbon to keep or clear any entry.</p>
          {groups.map((group) => (
            <div className="ed-open-block" key={group}>
              <div className="ed-open-title">{group}</div>
              {choices
                .filter((c) => c.group === group)
                .map((c) => (
                  <div className="row" key={c.id}>
                    <Link to={c.url}>
                      {c.title}
                      {c.price ? " · " + euro(c.price) : ""}
                    </Link>
                    <Save compact id={c.id} />
                  </div>
                ))}
            </div>
          ))}
        </aside>
      </div>
    </section>
  );
}

export function VisitSummary({ q, length }) {
  const { byId, list } = useContext(context);
  if (!q.has("plan")) return null;
  const visits = q
    .getAll("visit")
    .map((id) => byId.get(id))
    .filter((c) => c && !c.price && c.group !== "Stay");
  const tooLong = length && list.some((c) => c.day > length + 1);
  return (
    <div className="visit">
      <Link className="text" to="/itinerary">
        Saved homes
      </Link>
      {visits.length > 0 && (
        <p>Saved guides · {visits.map((v) => v.title).join(", ")}</p>
      )}
      {!!tooLong && (
        <p>
          Some saved notes land after check-out. Adjust them in your shortlist.
        </p>
      )}
    </div>
  );
}
