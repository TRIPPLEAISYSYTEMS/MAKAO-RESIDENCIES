import React, { useEffect, useRef, useState } from "react";

export function SunGlyph({ size = 16 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="5" fill="#f5b041" stroke="#c83728" strokeWidth="1.2" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
        <line
          key={deg}
          x1="12"
          y1="2.2"
          x2="12"
          y2="4.6"
          stroke="#d97724"
          strokeWidth="1.6"
          strokeLinecap="round"
          transform={`rotate(${deg} 12 12)`}
        />
      ))}
    </svg>
  );
}

export function MoonGlyph({ size = 16 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M19.2 14.6A8.1 8.1 0 0 1 9.4 4.8a8.4 8.4 0 1 0 9.8 9.8Z"
        fill="#e6eef8"
        stroke="#9bbbe0"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <circle cx="17.8" cy="6.2" r="1.1" fill="#dbe9fb" />
      <circle cx="20.4" cy="9.6" r="0.7" fill="#c7dcf6" />
    </svg>
  );
}

export function CelestialThemeBar({ theme = "light", home, stageRef }) {
  const isDark = theme === "dark";
  const cursorOrbRef = useRef(null);
  const cursorGlowRef = useRef(null);
  const [arcPresent, setArcPresent] = useState(false);

  // Track ambient top glow when the dotted arc dial is not visible
  useEffect(() => {
    let raf = 0;

    function updateAmbientGlow() {
      raf = 0;
      if (home && document.querySelector(".dial:not([hidden])")) {
        return;
      }

      const root = document.documentElement;
      if (home) {
        const el = stageRef?.current || document.getElementById("h-stage");
        const max = el ? Math.max(0, el.scrollWidth - el.clientWidth) : 0;
        const ratio = max > 4 && el ? Math.min(1, Math.max(0, el.scrollLeft / max)) : 0;
        root.style.setProperty("--celestial-x", `${(18 + ratio * 64).toFixed(2)}%`);
        root.style.setProperty("--celestial-y", "18px");
      } else {
        const max = Math.max(
          0,
          document.documentElement.scrollHeight - window.innerHeight,
        );
        const ratio = max > 4 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0.2;
        root.style.setProperty("--celestial-x", `${(16 + ratio * 68).toFixed(2)}%`);
        root.style.setProperty("--celestial-y", "18px");
      }
    }

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(updateAmbientGlow);
    };

    const el = home ? stageRef?.current || document.getElementById("h-stage") : null;
    updateAmbientGlow();

    if (el) {
      el.addEventListener("scroll", onScroll, { passive: true });
    } else {
      window.addEventListener("scroll", onScroll, { passive: true });
    }
    window.addEventListener("resize", onScroll);

    const ro = new ResizeObserver(onScroll);
    if (el) {
      ro.observe(el);
      if (el.firstElementChild) ro.observe(el.firstElementChild);
    } else {
      ro.observe(document.documentElement);
    }

    return () => {
      if (el) el.removeEventListener("scroll", onScroll);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      ro.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [home, stageRef]);

  // Detect whether the dotted arc bar (.dial) with the Sun/Moon is currently visible
  useEffect(() => {
    const checkArc = () => {
      const visible = Boolean(document.querySelector(".dial:not([hidden])"));
      setArcPresent(visible);
    };

    checkArc();
    const mo = new MutationObserver(checkArc);
    mo.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["hidden", "class"],
    });

    return () => mo.disconnect();
  }, [home]);

  // Track cursor spotlight glow across all pages and turn cursor into Sun/Moon when arc bar is absent
  useEffect(() => {
    const isFinePointer = window.matchMedia("(pointer: fine)").matches;
    if (!isFinePointer) return;

    const root = document.documentElement;
    const useCelestialCursor = !arcPresent;
    root.classList.toggle("has-celestial-cursor", useCelestialCursor);

    let raf = 0;
    let pointerX = -200;
    let pointerY = -200;
    let visible = false;
    let overInteractive = false;
    let overTextInput = false;

    const applyCursorFrame = () => {
      raf = 0;
      const orb = cursorOrbRef.current;
      const glow = cursorGlowRef.current;

      if (glow) {
        glow.style.setProperty("--cursor-x", `${pointerX}px`);
        glow.style.setProperty("--cursor-y", `${pointerY}px`);
        glow.classList.toggle("visible", visible);
      }

      if (orb) {
        orb.style.transform = `translate3d(${pointerX}px, ${pointerY}px, 0) translate(-50%, -50%) scale(${overInteractive ? 1.22 : 1})`;
        orb.classList.toggle("visible", visible && useCelestialCursor && !overTextInput);
        orb.classList.toggle("interactive", overInteractive);
      }
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(applyCursorFrame);
    };

    const onPointerMove = (e) => {
      if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") {
        return;
      }
      pointerX = e.clientX;
      pointerY = e.clientY;
      visible = true;

      const target = e.target;
      if (target instanceof Element) {
        overTextInput = Boolean(
          target.closest('input:not([type="range"]):not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]), textarea, select, [contenteditable="true"]'),
        );
        overInteractive = Boolean(
          target.closest('a, button, [role="button"], label[for], summary'),
        );
      } else {
        overTextInput = false;
        overInteractive = false;
      }
      schedule();
    };

    const onPointerLeave = () => {
      visible = false;
      schedule();
    };

    const onPointerDown = () => {
      const orb = cursorOrbRef.current;
      if (orb) orb.classList.add("pressed");
    };

    const onPointerUp = () => {
      const orb = cursorOrbRef.current;
      if (orb) orb.classList.remove("pressed");
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("mouseleave", onPointerLeave);
    window.addEventListener("blur", onPointerLeave);
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });

    // Re-sync visibility state whenever arcPresent toggles
    schedule();

    return () => {
      root.classList.remove("has-celestial-cursor");
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("mouseleave", onPointerLeave);
      window.removeEventListener("blur", onPointerLeave);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [arcPresent]);

  return (
    <>
      {/* Ambient full-page radial glow radiating from the sliding Sun or Crescent Moon */}
      <div className="celestial-glow" aria-hidden="true" />

      {/* Subtle cursor-following light shining on every page while hovering */}
      <div ref={cursorGlowRef} className="cursor-glow" aria-hidden="true" />

      {/* Sun (light mode) or Crescent Moon (night mode) cursor when the arc bar isn't present */}
      <div
        ref={cursorOrbRef}
        className={`cursor-celestial ${isDark ? "night" : "day"}`}
        data-testid="cursor-celestial"
        data-active={arcPresent ? "false" : "true"}
        aria-hidden="true"
      >
        {isDark ? <MoonGlyph size={19} /> : <SunGlyph size={19} />}
      </div>
    </>
  );
}

export function ThemeToggleButton({ theme, onToggle }) {
  const isDark = theme === "dark";
  return (
    <button
      type="button"
      className="theme-toggle label"
      onClick={onToggle}
      aria-pressed={isDark}
      aria-label={isDark ? "Switch to light mode" : "Switch to night mode"}
      title={isDark ? "Light mode" : "Night mode"}
      data-testid="theme-toggle"
    >
      <span className="theme-toggle-icon" aria-hidden="true">
        {isDark ? <MoonGlyph /> : <SunGlyph />}
      </span>
      <span className="theme-toggle-text">{isDark ? "Night" : "Light"}</span>
    </button>
  );
}
