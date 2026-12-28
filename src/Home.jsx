import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Photo, Action, Logo, Sun, Controls, src } from "./ui";
import { articles, euro } from "./data";
import { useStore } from "./store";
import { getStage, scrollElementIntoStage } from "./scroll";
import { Dial, useDay } from "./Day";

function Cover() {
  const [i, change] = useState(0);
  const slides = ["villa", "loft", "bedroom", "cabin"];
  const ref = useRef();
  useEffect(() => {
    const stage = getStage();
    if (!stage) return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const pan = () => {
      if (!media.matches && stage.scrollLeft <= innerWidth && ref.current)
        ref.current.style.transform =
          "translateX(" + stage.scrollLeft * 0.16 + "px)";
    };
    stage.addEventListener("scroll", pan, { passive: true });
    return () => stage.removeEventListener("scroll", pan);
  }, []);
  return (
    <section
      className="cover"
      aria-label="Curated Houses, BnBs, and 3D Tours at MAKAO"
    >
      <h1>
        <Sun />
        <Logo />
        <span className="label">Houses, BnBs &amp; 3D Tours</span>
      </h1>
      <div ref={ref} className="cinema">
        {slides.map((id, j) => (
          <img
            key={id}
            className={i === j ? "show" : ""}
            src={src(id)}
            alt={
              [
                "Modern limestone coastal villa with infinity pool at golden hour",
                "Open-plan oak herringbone living loft flooded with morning sunlight",
                "Serene boutique BnB bedroom suite with linen bedding and terrace doors",
                "Contemporary Nordic cedar and glass cabin glowing at twilight",
              ][j]
            }
            aria-hidden={i !== j}
            loading={j === 0 ? "eager" : "lazy"}
            decoding={j === 0 ? "sync" : "async"}
            fetchPriority={j === 0 ? "high" : "low"}
          />
        ))}
      </div>
      <div className="edge">
        <div className="soundset" aria-hidden="true" />
        <a
          href="#day"
          aria-label="Scroll right to begin"
          className="discover label"
          onClick={(e) => {
            e.preventDefault();
            scrollElementIntoStage(document.getElementById("day"));
          }}
        >
          Scroll to explore
        </a>
        <Controls i={i} count={4} change={change} />
      </div>
    </section>
  );
}

function Sprig() {
  return (
    <svg
      className="sprig"
      aria-hidden="true"
      viewBox="0 0 160 80"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
    >
      <path d="M22 68V34L80 10L138 34V68Z" />
      <path d="M62 68V44H98V68" />
      <path d="M38 42H52V56H38Z" />
      <path d="M108 42H122V56H108Z" />
      <path d="M10 68H150" />
    </svg>
  );
}

export function Home({ theme = "light" }) {
  const day = useDay();
  const { homes } = useStore();
  const featured = homes[0];
  const minRate = Math.min(...homes.map((h) => h.rate));

  return (
    <>
      <Cover day={day} />
      <Dial day={day} theme={theme} />
      <section id="day" className="welcome wrap">
        <Sprig />
        <span className="label">Curated Marketplace · {homes.length} Listed Homes</span>
        <h2>Stay inside the architecture</h2>
        <p>
          Browse realistic photography, compare upfront nightly rates and walk
          every room in interactive 3D before booking—or list your own house or
          BnB directly on MAKAO in minutes.
        </p>
        <div className="ed-actions" style={{ justifyContent: "center" }}>
          <Action to="/homes" solid>
            Browse homes
          </Action>
          <Action to="/post">Post a home</Action>
        </div>
      </section>

      <section className="morning wrap">
        <div className="shutters">
          <Photo
            id="loft"
            alt="Sunlit herringbone oak living room inside Atelier Brera Loft"
          />
        </div>
        <div>
          <span className="label">01 · Architectural Stays</span>
          <h2>
            Realistic
            <br /> photography
          </h2>
          <p>
            Every home showcases natural daylight, true floor areas, bedroom
            layouts and verified amenities—from coastal limestone villas to
            restored urban lofts and quiet timber cabins.
          </p>
          <Action to="/homes">Explore {homes.length} homes</Action>
        </div>
      </section>

      <section className="breakfast wrap">
        <div>
          <span className="label">02 · Upfront Rates</span>
          <h2>Clear pricing</h2>
          <p>
            No surprise checkout totals. Compare nightly base rates starting
            from {euro(minRate)}, cleaning fees, service charges and automatic
            weekly or monthly discounts side by side.
          </p>
          <Action to="/pricing">Pricing &amp; calculator</Action>
          <Photo
            id="bedroom"
            alt="Calm boutique BnB bedroom with linen bedding"
          />
        </div>
        <Photo
          id="kitchen"
          alt="Marble kitchen island opening to a garden pergola"
        />
      </section>

      <section className="grove">
        <Photo
          id="villa"
          alt="Villa Aurelia infinity pool and limestone facade"
        />
        <div>
          <span className="label">03 · Interactive Walkthrough</span>
          <h2>Explore inside in 3D</h2>
          <p>
            Switch seamlessly between dollhouse cutaway and eye-level interior
            views. Walk from the living salon to the marble kitchen, bedroom
            suite and pool terrace under morning sun or evening lamps.
          </p>
          <Action to="/tour" solid>
            Launch 3D tour
          </Action>
        </div>
      </section>

      <section className="noon">
        <Photo
          id={featured?.photos?.[0] || "courtyard"}
          alt={featured?.name || "Featured MAKAO home"}
        />
        <div>
          <span className="label">
            04 · Featured · {featured?.location} · From {euro(featured?.rate)} / night
          </span>
          <h2>{featured?.name}</h2>
          <Action to={featured?.url || "/homes"}>Inspect listing</Action>
        </div>
      </section>

      <section className="rest wrap">
        <Photo id="courtyard" alt="Restored townhouse courtyard with plunge pool" />
        <div>
          <span className="label">05 · For Homeowners &amp; Hosts</span>
          <h2>Post your house</h2>
          <p>
            Publish a BnB suite, apartment, cabin or family villa with your own
            photos, nightly rate, cleaning fee, discount rules and a matching
            interactive 3D interior tour.
          </p>
          <Action to="/post" solid>
            Create a listing
          </Action>
        </div>
        <Photo id="bedroom" alt="Warm plastered BnB guest suite" />
      </section>

      <section className="evening">
        <div className="wrap">
          <span className="label">06 · Guest Add-ons</span>
          <h2>Ready for arrival</h2>
          <Photo
            id="kitchen"
            alt="Warm walnut kitchen table prepared for guests"
          />
          <p>
            Pair any stay with a private chef dinner, morning pantry hamper,
            early check-in or station transfer.
          </p>
          <Action to="/experiences">View add-ons</Action>
        </div>
      </section>

      <section className="supper wrap">
        <Photo
          id="cabin"
          alt="Nordic cedar cabin glowing softly in the pine forest at twilight"
        />
        <div>
          <span className="label">07 · After Dark</span>
          <h2>Evening ambiance</h2>
          <p>
            Preview how every space settles after sunset—toggle evening lighting
            inside our 3D house explorer to see warm pendant lamps and hearth
            glow before you reserve.
          </p>
          <Action to="/tour">Preview in 3D</Action>
        </div>
        <Photo id="loft" alt="Warm plaster fireplace inside living room" />
      </section>

      <section className="beyond wrap">
        <div>
          <span className="label">08 · Neighbourhood Guides</span>
          <h2>Four regions</h2>
          <p>
            From Amalfi cliffside trails and Brera gallery courtyards to Tuscan
            farmhouse kitchens and alpine timber valleys.
          </p>
          <Action to="/destination">Area guides</Action>
          <br />
          <Action to="/offers">Seasonal offers</Action>
          <br />
          <Action to="/itinerary">Saved shortlist</Action>
        </div>
        <Photo id="courtyard" alt="Shaded jasmine courtyard patio" />
      </section>

      <section className="atlas">
        <Link to="/map">
          <Photo id="villa" alt="Explore MAKAO properties on the interactive map" />
          <span className="label solid">Open property map</span>
        </Link>
      </section>

      <section className="journalTease wrap">
        <span className="label">Notes on architecture &amp; hosting</span>
        <h2>The Notebooks</h2>
        <div className="trio">
          {articles.slice(0, 3).map((a) => (
            <Link key={a.slug} to={a.url}>
              <Photo id={a.pic} alt={a.title} />
              <h3>{a.title}</h3>
            </Link>
          ))}
        </div>
        <Action to="/journal">Read the notebooks</Action>
      </section>

      <section className="closing">
        <Photo
          id="cabin"
          alt="Nordic timber house glowing softly under twilight sky"
        />
        <div className="goodnight">
          <span className="label">Direct stays · Instant quotes</span>
          <div className="script">Feel right at home.</div>
        </div>
        <div className="lastcall">
          <Sun />
          <h2>Stay or list</h2>
          <Action to="/reservations" solid>
            Book a stay
          </Action>
          <Action to="/post">Post a home</Action>
        </div>
      </section>
    </>
  );
}
