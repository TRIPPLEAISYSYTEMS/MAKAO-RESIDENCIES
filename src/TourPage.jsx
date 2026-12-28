import React, { useMemo } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { useStore } from "./store";
import { euro } from "./data";
import { Action } from "./ui";
import { HouseTour3D } from "./components/HouseTour3D";

export function TourPage() {
  const { homes } = useStore();
  const [params, setParams] = useSearchParams();
  const requested = params.get("home");

  const activeHome = useMemo(() => {
    if (!homes.length) return null;
    return homes.find((h) => h.slug === requested) || homes[0];
  }, [homes, requested]);

  function selectHome(slug) {
    const next = new URLSearchParams(params);
    next.set("home", slug);
    setParams(next, { replace: true });
  }

  if (!activeHome) return null;

  return (
    <>
      <section className="tour-page" aria-label="Interactive 3D house exploration">
        <div className="tour-topbar">
          <div className="tour-topbar-left">
            <div className="ed-folio-sm" style={{ margin: 0 }}>
              3D Interior Studio
            </div>
            <label style={{ margin: 0, display: "inline-flex", alignItems: "center", gap: 10 }}>
              <span className="label" style={{ color: "var(--olive)" }}>
                Property
              </span>
              <select
                className="tour-select"
                aria-label="Choose property to explore in 3D"
                value={activeHome.slug}
                onChange={(e) => selectHome(e.target.value)}
              >
                {homes.map((h) => (
                  <option key={h.slug} value={h.slug}>
                    {h.name} — {h.location}
                  </option>
                ))}
              </select>
            </label>
            <span className="tour-topbar-meta">
              {activeHome.size} m² · {activeHome.bedrooms} bd · {activeHome.bathrooms} ba ·{" "}
              {euro(activeHome.rate)}/night
            </span>
          </div>

          <div className="ed-actions" style={{ marginTop: 0 }}>
            <Link className="label action" to={activeHome.url}>
              View listing
            </Link>
            <Action solid to={`/reservations?home=${activeHome.slug}`}>
              Book this home
            </Action>
          </div>
        </div>

        <div className="tour-stage-full">
          <HouseTour3D
            homeName={activeHome.name}
            preset={activeHome.tourPreset || "villa"}
            initialFinish={activeHome.finish || "oak-linen"}
            initialView="dollhouse"
          />
        </div>
      </section>

      <div className="ed-page" style={{ paddingTop: 32, paddingBottom: 48 }}>
        <div className="ed-meta" style={{ marginBottom: 0 }}>
          <span>
            Location<strong>{activeHome.location}</strong>
          </span>
          <span>
            Host<strong>{activeHome.host || "MAKAO Host"}</strong>
          </span>
          <span>
            Layout<strong>{activeHome.beds || `${activeHome.bedrooms} bedrooms`}</strong>
          </span>
          <span>
            Controls<strong>Drag to orbit · Scroll to zoom · WASD inside · H dock</strong>
          </span>
        </div>
      </div>
    </>
  );
}
