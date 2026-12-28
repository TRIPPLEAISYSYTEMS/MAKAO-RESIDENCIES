import React, { useState, useRef } from "react";
import { Link } from "react-router-dom";
import { Photo, Action, num } from "./ui";
import { euro } from "./data";
import { useStore } from "./store";

export function Estate() {
  const { homes } = useStore();
  const [n, set] = useState(0);
  const [night, light] = useState(false);
  const [zoom, scale] = useState(1);
  const [pos, pan] = useState([0, 0]);
  const drag = useRef(null);

  const safeIdx = homes.length ? n % homes.length : 0;
  const active = homes[safeIdx];

  function clamp(offset, z) {
    return offset.map((v) =>
      Math.max(-50 * (z - 1), Math.min(50 * (z - 1), v)),
    );
  }
  function focus(z, index = safeIdx) {
    const h = homes[index];
    if (!h) return;
    scale(z);
    pan(clamp([(50 - (h.mapX ?? 50)) * z, (50 - (h.mapY ?? 50)) * z], z));
  }
  function pick(i) {
    set(i);
    focus(zoom, i);
  }
  function begin(e) {
    if (zoom === 1 || e.target.closest("button")) return;
    const { width, height } = e.currentTarget.getBoundingClientRect();
    drag.current = { x: e.clientX, y: e.clientY, width, height, pos };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.classList.add("dragging");
  }
  function move(e) {
    const d = drag.current;
    if (!d) return;
    pan(
      clamp(
        [
          d.pos[0] + (100 * (e.clientX - d.x)) / d.width,
          d.pos[1] + (100 * (e.clientY - d.y)) / d.height,
        ],
        zoom,
      ),
    );
  }
  function finish(e) {
    drag.current = null;
    e.currentTarget.classList.remove("dragging");
  }

  if (!active) return null;

  return (
    <section className={"map " + (night ? "afterDark" : "")}>
      <section className="ed-s2-head">
        <div className="ed-folio-sm">
          Property Atlas
          <br />
          {homes.length} Listed Homes
        </div>
        <div className="ed-s2-title">
          <h1 className="ed-display">Explore MAKAO</h1>
        </div>
        <div className="ed-num">{num(safeIdx + 1)}</div>
      </section>
      <section className="ed-meta">
        <span>
          Selected home<strong>{active.name}</strong>
        </span>
        <span>
          Atmosphere<strong>{night ? "After dark" : "Daylight"}</strong>
        </span>
        <span>
          Nightly base<strong>{euro(active.rate)} / night</strong>
        </span>
        <span>
          Index<strong>{num(safeIdx + 1)} of {num(homes.length)}</strong>
        </span>
      </section>
      <div>
        <div className="mapSide">
          <div className="row maptools">
            <button type="button" className="label" onClick={() => light(!night)}>
              {night ? "☼  Daylight" : "☾  After dark"}
            </button>
            <span>
              <button
                type="button"
                onClick={() => focus(Math.max(1, zoom - 0.5))}
                disabled={zoom === 1}
                aria-label="Zoom out map"
              >
                −
              </button>
              <button type="button" onClick={() => focus(1)} aria-label="Reset zoom">
                {100 * zoom}%
              </button>
              <button
                type="button"
                onClick={() => focus(Math.min(3, zoom + 0.5))}
                disabled={zoom >= 3}
                aria-label="Zoom in map"
              >
                +
              </button>
            </span>
          </div>
          <div
            className={"viewport " + (zoom > 1 ? "zoomed" : "")}
            onPointerDown={begin}
            onPointerMove={move}
            onLostPointerCapture={finish}
            onPointerCancel={finish}
            onPointerUp={finish}
            style={{
              background: night ? "#122630" : "#ece6d8",
              border: "1px solid var(--line)",
            }}
          >
            <div
              className="drawing"
              style={{
                transform:
                  "translate(" +
                  pos[0] +
                  "%," +
                  pos[1] +
                  "%) scale(" +
                  zoom +
                  ")",
                "--inverse": 1 / zoom,
                aspectRatio: "3 / 2",
                position: "relative",
              }}
            >
              {/* Clean architectural coordinate map SVG */}
              <svg
                viewBox="0 0 1200 800"
                style={{ width: "100%", height: "100%", display: "block" }}
                role="img"
                aria-label="Architectural coordinate map of MAKAO houses and BnBs"
              >
                <rect
                  width="1200"
                  height="800"
                  fill={night ? "#132934" : "#ece6d8"}
                />
                {/* Topographic contour arcs */}
                <g
                  fill="none"
                  stroke={night ? "#2d4c5b" : "#c6beaa"}
                  strokeWidth="1.2"
                >
                  <path d="M-80 200 C 260 120, 480 280, 760 180 C 980 100, 1120 220, 1280 160" />
                  <path d="M-60 360 C 240 280, 540 440, 820 340 C 1020 260, 1140 380, 1280 310" />
                  <path d="M-80 540 C 220 460, 460 610, 760 510 C 980 440, 1120 560, 1280 490" />
                  <path d="M-40 680 C 260 600, 520 740, 880 650 C 1060 605, 1160 690, 1280 640" />
                </g>
                {/* Swiss coordinate grid lines */}
                <g
                  stroke={night ? "rgba(250,247,239,0.08)" : "rgba(39,61,54,0.1)"}
                  strokeWidth="1"
                >
                  {[200, 400, 600, 800, 1000].map((x) => (
                    <line key={`vx-${x}`} x1={x} y1="0" x2={x} y2="800" />
                  ))}
                  {[160, 320, 480, 640].map((y) => (
                    <line key={`hy-${y}`} x1="0" y1={y} x2="1200" y2={y} />
                  ))}
                </g>
                {/* Coastal water basin */}
                <path
                  d="M0 640 C 220 600, 380 680, 620 690 C 860 700, 1040 620, 1200 660 L 1200 800 L 0 800 Z"
                  fill={night ? "#0d1f28" : "#d1dee0"}
                  opacity="0.85"
                />
                {/* Connecting dotted path between homes */}
                <polyline
                  fill="none"
                  stroke={night ? "#f4b876" : "#c83728"}
                  strokeWidth="1.5"
                  strokeDasharray="6 6"
                  opacity="0.55"
                  points={homes
                    .map(
                      (h) =>
                        `${Math.round(((h.mapX ?? 50) / 100) * 1200)},${Math.round(
                          ((h.mapY ?? 50) / 100) * 800,
                        )}`,
                    )
                    .join(" ")}
                />
                {/* Axis labels */}
                <g
                  fill={night ? "rgba(250,247,239,0.45)" : "rgba(83,93,61,0.75)"}
                  fontFamily="'DM Sans Variable', sans-serif"
                  fontSize="14"
                  letterSpacing="2"
                >
                  <text x="32" y="42">ALPINE &amp; LAKES</text>
                  <text x="970" y="42">DOLOMITES</text>
                  <text x="32" y="766">MEDITERRANEAN COAST</text>
                </g>
              </svg>

              {homes.map((h, i) => (
                <button
                  type="button"
                  style={{
                    left: (h.mapX ?? 50) + "%",
                    top: (h.mapY ?? 50) + "%",
                  }}
                  key={h.slug}
                  aria-label={`${h.name} — ${euro(h.rate)} per night`}
                  aria-pressed={safeIdx === i}
                  onClick={() => pick(i)}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="stop" aria-live="polite">
          <Photo
            id={active.photos?.[0] || "villa"}
            key={active.slug}
            alt={active.name}
            eager
          />
          <span className="label">
            {num(safeIdx + 1)} / {num(homes.length)} · {active.type}
          </span>
          <h3>{active.name}</h3>
          <p>
            {active.location} · {euro(active.rate)}/night · {active.size} m² · Up to{" "}
            {active.max} guests
          </p>
          <p>{active.line}</p>
          <div className="ed-actions" style={{ marginTop: 14 }}>
            <Action solid to={active.url}>
              Open listing
            </Action>
            <Link className="label action" to={`/tour?home=${active.slug}`}>
              3D Tour
            </Link>
          </div>
        </div>
      </div>
      <div className="filters">
        {homes.map((h, i) => (
          <button
            type="button"
            key={h.slug}
            aria-pressed={safeIdx === i}
            onClick={() => pick(i)}
          >
            {i + 1}. {h.name}
          </button>
        ))}
      </div>
    </section>
  );
}
