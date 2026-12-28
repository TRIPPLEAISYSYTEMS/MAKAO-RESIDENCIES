import React, { useEffect, useState, useRef } from "react";
import { getStage, scrollElementIntoStage } from "./scroll";
import { SunGlyph, MoonGlyph } from "./components/CelestialThemeBar";

const chapters = [
  ["morning", "01", "Light-filled stays"],
  ["breakfast", "02", "Pricing upfront"],
  ["grove", "03", "3D exploration"],
  ["noon", "04", "Featured homes"],
  ["rest", "05", "Post a home"],
  ["evening", "06", "Guest add-ons"],
  ["supper", "07", "After dark"],
  ["closing", "08", "Stay or list"],
];

const quiet = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const arcY = (t) => 21 - 48 * t * (1 - t);

export function useDay() {
  const [hour, set] = useState(0);
  const [progress, setProgress] = useState(0);
  const [active, open] = useState(false);

  useEffect(() => {
    const stage = getStage();
    if (!stage) return;
    const moments = chapters.map(([name]) =>
      document.querySelector(".home ." + name),
    );
    const start = document.getElementById("day");
    if (!start || moments.some((m) => !m)) return;

    let frame;
    function track() {
      frame = null;
      const coords = moments.map((el) => el.getBoundingClientRect());
      const w = innerWidth;
      const focal = w * 0.52;
      open(
        start.getBoundingClientRect().left < w * 0.42 &&
          coords.at(-1).right > w * 0.22,
      );

      let idx = coords.findLastIndex((r) => r.left <= focal);
      if (coords[6].right < w * 0.38 && idx === 6) idx = 7;
      set(Math.max(0, idx));

      // Continuous interpolation along the 8 chapter dots (0..1)
      let t = 0;
      const maxScroll = Math.max(0, stage.scrollWidth - stage.clientWidth);
      if (maxScroll > 4 && stage.scrollLeft >= maxScroll - 4) {
        t = 1;
      } else if (coords[0].left >= focal) {
        t = 0;
      } else if (coords[7].left <= focal) {
        t = 1;
      } else {
        for (let k = 0; k < 7; k++) {
          const a = coords[k].left;
          const b = coords[k + 1].left;
          if (b <= a && focal <= a && focal >= b) {
            t = (k + (a - focal) / Math.max(1, a - b)) / 7;
            break;
          }
          if (a <= b && focal >= a && focal <= b) {
            t = (k + (focal - a) / Math.max(1, b - a)) / 7;
            break;
          }
        }
      }
      // Fallback smooth ratio if panel ordering overlaps
      if (Number.isNaN(t)) t = Math.max(0, idx) / 7;
      t = Math.min(1, Math.max(0, t));
      if (coords[6].right < w * 0.38 && t < 1) {
        t = Math.max(t, Math.min(1, 6 / 7 + (w * 0.38 - coords[6].right) / (w * 0.25) / 7));
      }
      setProgress(t);

      if (!quiet()) {
        for (let i = 0; i < coords.length; i++) {
          const r = coords[i];
          const p = Math.min(1, Math.max(0, (w - r.left) / (w * 0.72)));
          moments[i].style.setProperty("--reveal", p);
        }
      }
    }

    const tick = () => {
      if (!frame) frame = requestAnimationFrame(track);
    };
    track();
    stage.addEventListener("scroll", tick, { passive: true });
    window.addEventListener("resize", tick);
    return () => {
      stage.removeEventListener("scroll", tick);
      window.removeEventListener("resize", tick);
      cancelAnimationFrame(frame);
    };
  }, []);

  return { hour, progress, active };
}

export function Dial({ day, theme = "light" }) {
  const [choice, preview] = useState(null);
  const [dragT, setDragT] = useState(null);
  const [dragging, drag] = useState(false);
  const rail = useRef();
  const orbRef = useRef();

  const t = dragT ?? day.progress;
  const i = choice ?? day.hour;
  const isDark = theme === "dark";

  const pointerToT = (e) => {
    const rect = rail.current.getBoundingClientRect();
    return Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
  };

  function go(index) {
    const target = document.querySelector(".home ." + chapters[index][0]);
    if (target) scrollElementIntoStage(target, 0);
    preview(null);
    setDragT(null);
  }

  // Project the Sun / Moon orb's exact viewport coordinates onto the page-wide ambient glow
  useEffect(() => {
    if (!day.active || !rail.current) return;

    const syncGlow = () => {
      const rect = rail.current?.getBoundingClientRect();
      if (!rect || rect.width === 0) return;
      const x = rect.left + rect.width * t;
      const y = rect.top + arcY(t);
      document.documentElement.style.setProperty("--celestial-x", `${x.toFixed(1)}px`);
      document.documentElement.style.setProperty("--celestial-y", `${y.toFixed(1)}px`);
    };

    syncGlow();
    window.addEventListener("resize", syncGlow);
    return () => window.removeEventListener("resize", syncGlow);
  }, [day.active, t]);

  return (
    <nav
      aria-label="Chapters at MAKAO"
      className={"dial " + (i >= 6 ? "late" : "")}
      hidden={!day.active}
    >
      <div className="currentMoment">
        <span className="label">{chapters[i][1]}</span>
        <em>{chapters[i][2]}</em>
      </div>
      <div
        className="arc"
        ref={rail}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          const nextT = pointerToT(e);
          setDragT(nextT);
          preview(Math.round(nextT * 7));
          drag(true);
        }}
        onPointerMove={(e) => {
          if (dragging) {
            const nextT = pointerToT(e);
            setDragT(nextT);
            preview(Math.round(nextT * 7));
          }
        }}
        onPointerCancel={() => {
          drag(false);
          preview(null);
          setDragT(null);
        }}
        onPointerUp={(e) => {
          if (dragging) {
            const nextT = pointerToT(e);
            go(Math.round(nextT * 7));
            drag(false);
          }
        }}
      >
        <svg
          className="orbit"
          viewBox="0 0 700 30"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0 21 Q350 -3 700 21" fill="none" stroke="currentColor" />
          <path
            className="orbit-fill"
            d="M0 21 Q350 -3 700 21"
            fill="none"
            pathLength="100"
            strokeDasharray={`${(t * 100).toFixed(2)} 100`}
          />
        </svg>

        {chapters.map(([k, labelNum, name], n) => (
          <button
            type="button"
            key={k}
            aria-label={labelNum + " " + name}
            aria-current={i === n ? "time" : undefined}
            style={{
              left: (n / 7) * 100 + "%",
              top: arcY(n / 7),
            }}
            onClick={(e) => {
              if (!e.detail) go(n);
            }}
          >
            <i />
            <small>{labelNum}</small>
          </button>
        ))}

        {/* Sliding Sun (Light mode) or Crescent Moon (Night mode) directly on the arc */}
        <span
          ref={orbRef}
          className={`arc-celestial ${dragging ? "dragging" : ""}`}
          data-testid="arc-celestial-orb"
          aria-hidden="true"
          style={{
            left: `${(t * 100).toFixed(2)}%`,
            top: `${arcY(t).toFixed(2)}px`,
          }}
        >
          {isDark ? <MoonGlyph size={17} /> : <SunGlyph size={17} />}
        </span>
      </div>
      <span aria-hidden="true" />
    </nav>
  );
}
