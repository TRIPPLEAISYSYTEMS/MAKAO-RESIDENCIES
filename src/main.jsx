import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Link,
  Routes,
  Route,
  useLocation,
  useNavigationType,
} from "react-router-dom";
import { Logo, Menu, Footer, Action, Arrow } from "./ui";
import { Home } from "./Home";
import { articles, guides, pages } from "./data";
import { StoreProvider, useStore } from "./store";
import { HomesDirectory, HomeDetail } from "./Rooms";
import { TourPage } from "./TourPage";
import { PostHome } from "./PostHome";
import { PricingPage } from "./PricingPage";
import { Booking } from "./Booking";
import {
  Story,
  Collection,
  Index,
  Article,
  MapPage,
  Gallery,
  Contact,
} from "./Pages";
import "@fontsource-variable/syne";
import "@fontsource-variable/dm-sans";
import "@fontsource/allura/latin-400.css";
import "./style.css";
import "./rivieraday.css";
import "./illustrated.css";
import "./horizontal.css";
import "./editorial.css";
import "./loader.css";
import { Loader } from "./Loader";
import { Planner, PlannerLink, Itinerary } from "./Itinerary";
import { Effects } from "./Effects";
import {
  useHorizontalEngine,
  scrollElementIntoStage,
  scrollStageBy,
  scrollStageTo,
} from "./scroll";
import {
  CelestialThemeBar,
  ThemeToggleButton,
} from "./components/CelestialThemeBar";

const THEME_KEY = "makao.theme.v1";

function loadInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    // ignore storage errors
  }
  return "light";
}

const positions = new Map();
history.scrollRestoration = "manual";

function App() {
  const { homes } = useStore();
  const { pathname, hash, key } = useLocation();
  const nav = useNavigationType();
  const path = pathname.replace(/\/+$/, "") || "/";
  const [menu, setMenu] = useState(false);
  const [scroll, setScroll] = useState(false);
  const [rail, setRail] = useState({ pct: 0, canPrev: false, canNext: false });
  const [theme, setTheme] = useState(loadInitialTheme);
  const stageRef = useRef(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#0d1a20" : "#faf7ef");
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === "dark" ? "light" : "dark"));

  const home = path === "/";
  const book = path === "/reservations";
  const currentHome = homes.find(
    (h) => h.url === path || `/rooms/${h.slug}` === path,
  );
  const bookUrl = currentHome
    ? "/reservations?home=" + currentHome.slug
    : "/reservations";

  useHorizontalEngine(stageRef, home);

  useLayoutEffect(() => {
    const titleBase =
      currentHome?.name || pages[path] || (path.startsWith("/homes/") ? "Residence" : "Not found");
    document.title = titleBase + " — MAKAO · Curated Houses & BnBs";
    document.documentElement.classList.toggle("h-mode", home);
    setMenu(false);

    if (nav !== "POP" && !book && !hash)
      document.querySelector("main")?.focus({ preventScroll: true });

    if (home) {
      const stage = stageRef.current;
      if (!stage) return;

      let frame;
      function measure() {
        frame = null;
        const x = stage.scrollLeft;
        const max = Math.max(0, stage.scrollWidth - stage.clientWidth);
        setScroll(x > 55);
        positions.set(key, x);
        setRail({
          pct: max > 4 ? Math.min(100, Math.max(0, (x / max) * 100)) : 0,
          canPrev: x > 32,
          canNext: max > 32 && x < max - 32,
        });
      }
      const onScroll = () => {
        if (!frame) frame = requestAnimationFrame(measure);
      };

      const target = hash ? document.getElementById(hash.slice(1)) : null;
      if (target) {
        requestAnimationFrame(() => scrollElementIntoStage(target, 0, true));
      } else {
        scrollStageTo(nav === "POP" ? positions.get(key) || 0 : 0, true);
      }

      measure();
      stage.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
      const ro = new ResizeObserver(onScroll);
      ro.observe(stage);
      if (stage.firstElementChild) ro.observe(stage.firstElementChild);

      return () => {
        stage.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
        ro.disconnect();
        if (frame) cancelAnimationFrame(frame);
      };
    }

    setRail({ pct: 0, canPrev: false, canNext: false });
    function update() {
      setScroll(scrollY > 55);
      positions.set(key, scrollY);
    }
    if (!book || nav === "POP") {
      const target = hash ? document.getElementById(hash.slice(1)) : null;
      if (target) target.scrollIntoView();
      else window.scrollTo(0, nav === "POP" ? positions.get(key) || 0 : 0);
    }
    update();
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, [key, home, path, currentHome?.name]);

  useEffect(() => {
    const stage = home ? stageRef.current : null;
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) {
            e.target.classList.add("seen");
            obs.unobserve(e.target);
          }
      },
      home
        ? { root: stage, rootMargin: "0px 140px 0px 140px" }
        : { rootMargin: "100px" },
    );
    document.querySelectorAll("main .photo").forEach((el) => {
      const offscreen = home
        ? el.getBoundingClientRect().left > innerWidth
        : el.getBoundingClientRect().top > innerHeight;
      if (offscreen) {
        el.classList.add("reveal");
        obs.observe(el);
      }
    });
    return () => obs.disconnect();
  }, [path, home]);

  const showEdgeNav = home && scroll && (rail.canPrev || rail.canNext);

  return (
    <>
      <a className="skip" href="#main">
        Skip to main content
      </a>
      <CelestialThemeBar theme={theme} home={home} stageRef={stageRef} />
      <header className={home && !scroll ? "clear" : ""}>
        <button
          type="button"
          className="hamburger label"
          onClick={() => setMenu(true)}
          aria-expanded={menu}
        >
          <i />
          Index
        </button>
        {(!home || scroll) && (
          <Link to="/" className="brand" aria-label="MAKAO home page">
            <Logo />
          </Link>
        )}
        <div className="tools">
          <ThemeToggleButton theme={theme} onToggle={toggleTheme} />
          {!book && path !== "/itinerary" && <PlannerLink />}
          {book ? (
            <Link className="label leave" to="/">
              Leave
            </Link>
          ) : (
            <Link className="label reserve" to={bookUrl}>
              Reserve now
            </Link>
          )}
        </div>
      </header>
      <Effects path={path} />
      {menu && <Menu close={() => setMenu(false)} />}
      <div
        id="h-stage"
        className={home ? "h-stage" : "v-stage"}
        ref={stageRef}
      >
        <main
          id="main"
          key={path}
          tabIndex={-1}
          className={home ? "home" : path === "/tour" ? "tour-main" : "inner"}
        >
          <Routes>
            <Route path="/" element={<Home theme={theme} />} />
            <Route path="/homes" element={<HomesDirectory />} />
            <Route path="/homes/:slug" element={<HomeDetail />} />
            <Route path="/rooms" element={<HomesDirectory />} />
            <Route path="/rooms/:slug" element={<HomeDetail />} />
            <Route path="/tour" element={<TourPage />} />
            <Route path="/post" element={<PostHome />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/itinerary" element={<Itinerary />} />
            <Route path="/story" element={<Story />} />
            <Route path="/reservations" element={<Booking />} />
            <Route path="/map" element={<MapPage />} />
            <Route path="/experiences" element={<Collection kind="experiences" />} />
            <Route path="/offers" element={<Collection kind="offers" />} />
            <Route path="/destination" element={<Index />} />
            <Route path="/journal" element={<Index journal />} />
            <Route path="/gallery" element={<Gallery />} />
            <Route path="/contact" element={<Contact />} />
            {[articles, guides].map((items) =>
              items.map((a) => (
                <Route
                  key={a.url}
                  path={a.url}
                  element={<Article a={a} items={items} />}
                />
              )),
            )}
            <Route
              path="*"
              element={
                <div className="intro">
                  <h1>Beyond the map</h1>
                  <Action to="/">Back to MAKAO</Action>
                </div>
              }
            />
          </Routes>
        </main>
        {!book && path !== "/tour" && <Footer />}
      </div>
      {home && (rail.canPrev || rail.canNext) && (
        <div className="h-progress" aria-hidden="true">
          <span style={{ transform: `scaleX(${rail.pct / 100})` }} />
        </div>
      )}
      {showEdgeNav && (
        <div className="h-nav" aria-label="Horizontal navigation">
          <button
            type="button"
            className="circle"
            aria-label="Scroll left"
            disabled={!rail.canPrev}
            onClick={() => scrollStageBy(-Math.min(760, innerWidth * 0.72))}
          >
            <Arrow deg={180} />
          </button>
          <button
            type="button"
            className="circle"
            aria-label="Scroll right"
            disabled={!rail.canNext}
            onClick={() => scrollStageBy(Math.min(760, innerWidth * 0.72))}
          >
            <Arrow />
          </button>
        </div>
      )}
    </>
  );
}

createRoot(document.getElementById("root")).render(
  <BrowserRouter basename={import.meta.env.BASE_URL}>
    <Loader />
    <StoreProvider>
      <Planner>
        <App />
      </Planner>
    </StoreProvider>
  </BrowserRouter>,
);
