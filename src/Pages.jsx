import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Save } from "./Itinerary";
import { Estate } from "./Estate";
import { Photo, Action, Viewer, num } from "./ui";
import { extras, articles, guides, offers, euro, routes } from "./data";
import { useStore } from "./store";

export function Story() {
  return (
    <div className="ed-page">
      <section className="ed-band">
        <div className="ed-s1-head">
          <div className="ed-folio">
            MAKAO
            <br />
            The Platform
          </div>
          <h1 className="ed-display">Homes worth walking inside</h1>
        </div>

        <div className="ed-meta">
          <span>
            Concept<strong>Curated houses &amp; BnBs</strong>
          </span>
          <span>
            Spatial preview<strong>Interactive 3D interiors</strong>
          </span>
          <span>
            Pricing<strong>All fees shown upfront</strong>
          </span>
          <span>
            Hosting<strong>Publish directly in browser</strong>
          </span>
        </div>

        <div className="ed-s1-grid">
          <div className="ed-copy">
            <p>
              MAKAO brings together independent homeowners, architects, and boutique BnB hosts in one calm directory. Instead of crowded grids and surprise checkout charges, every listing reads like a clear architectural dossier.
            </p>
            <p>
              Inspect realistic photography, step inside a live 3D cutaway of the living room, kitchen, and bedrooms, and test dates inside the transparent cost calculator before reserving.
            </p>
          </div>
          <div className="ed-triptych">
            <Photo id="villa" alt="Coastal limestone villa exterior" eager />
            <Photo id="loft" alt="Sunlit oak herringbone living room" eager />
            <Photo id="kitchen" alt="Carrara marble island kitchen" eager />
          </div>
        </div>
      </section>

      <section className="ed-band">
        <div className="ed-s3-head">
          <div className="ed-folio-sm">For Guests &amp; Hosts</div>
          <h2 className="ed-h2">Honest light, honest numbers</h2>
          <div className="ed-folio-sm">Zero clutter</div>
        </div>

        <div className="ed-s3-top">
          <div className="ed-s3-wide">
            <Photo id="courtyard" alt="Shaded townhouse courtyard and plunge pool" />
          </div>
          <div className="ed-s3-col1 ed-copy">
            <p>
              Homeowners can post a new villa, loft, cabin, or suite in minutes—setting base nightly rates, weekend extras, seasonal adjustments, cleaning fees, and weekly discounts with live preview quotes.
            </p>
            <p>
              Every posted listing automatically gains an interactive 3D walkthrough matched to the selected architectural layout and finish palette.
            </p>
          </div>
          <div className="ed-s3-col2 ed-copy">
            <p>
              Travellers can filter by type, budget, or guest count, compare nightly rates side by side, shortlist favourites, and export a printable PDF itinerary.
            </p>
            <p>
              Listings and bookings you create are stored locally right inside this browser session so everything stays fast and private.
            </p>
          </div>
        </div>

        <div className="ed-s3-bottom">
          <div className="ed-s3-statement">
            <p className="ed-lead">
              Every house deserves to be understood before you unpack your bags.
            </p>
            <p className="script">Welcome to MAKAO</p>
            <div className="ed-actions">
              <Action solid to="/post">Post a home</Action>
              <Action to="/tour">Explore 3D Studio</Action>
            </div>
          </div>
          <div className="ed-s3-square">
            <Photo id="bedroom" alt="Calm limewash primary bedroom suite" />
          </div>
        </div>
      </section>
    </div>
  );
}

export function Collection({ kind }) {
  const isOffer = kind === "offers";
  const items = isOffer ? offers : extras;
  return (
    <div className="ed-page">
      <section className="ed-band">
        <div className="ed-s1-head">
          <div className="ed-folio">
            {isOffer ? "Seasonal invitations" : "Stay enhancements"}
          </div>
          <h1 className="ed-display">
            {isOffer ? "Seasonal offers" : "Stay add-ons"}
          </h1>
        </div>

        <div className="ed-meta">
          <span>
            Entries<strong>{num(items.length)} available</strong>
          </span>
          <span>
            Booking<strong>{isOffer ? "One per stay" : "Optional per booking"}</strong>
          </span>
          <span>
            Pricing<strong>Applied transparently</strong>
          </span>
          <span>
            Availability<strong>Participating homes</strong>
          </span>
        </div>

        <div className="ed-copy" style={{ maxWidth: "62ch" }}>
          <p>
            {isOffer
              ? "Choose an invitation when booking qualifying nights to unlock automatic weekly savings or a complimentary pantry hamper."
              : "Pair your house rental with optional services prepared by local cooks, drivers, and neighbourhood guides."}
          </p>
        </div>
      </section>

      {items.map((item, i) => (
        <section key={item.id} className="ed-band">
          <div className="ed-s2-head">
            <div className="ed-folio-sm">
              {isOffer ? "Offer" : "Add-on"}
            </div>
            <div className="ed-s2-title">
              <h2 className="ed-h2">{item.name || item.title}</h2>
            </div>
            <div className="ed-num">{num(i + 1)}</div>
          </div>

          <div className="ed-meta">
            <span>
              {isOffer ? "Stay length" : "Schedule"}
              <strong>
                {isOffer ? "Minimum " + item.min + " nights" : item.time}
              </strong>
            </span>
            <span>
              {isOffer ? "Privilege" : "Price"}
              <strong>
                {isOffer
                  ? item.discount
                    ? `−${Math.round(item.discount * 100)}% nightly`
                    : "Complimentary pantry"
                  : euro(item.price)}
              </strong>
            </span>
            <span>
              Applies to<strong>All listed homes</strong>
            </span>
            <span>
              Reference<strong>{num(i + 1)} / {num(items.length)}</strong>
            </span>
          </div>

          <div className="ed-s2-stage ed-s2-two">
            <div className="ed-s2-copy ed-copy">
              <p>{item.copy}</p>
              <div className="ed-actions">
                <Action
                  solid
                  to={
                    "/reservations?" + (isOffer ? "offer" : "add") + "=" + item.id
                  }
                >
                  {isOffer ? "Apply offer" : "Add to booking"}
                </Action>
                {!isOffer && <Save id={item.id} />}
              </div>
            </div>
            <div className="ed-s2-hero">
              <Photo id={item.pic} alt={item.name || item.title} eager={i === 0} />
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}

export function Index({ journal = false }) {
  const items = journal ? articles : guides;
  const [hovered, setHovered] = useState(items[0].url);
  const preview = items.find((a) => a.url === hovered) || items[0];

  return (
    <div className="ed-page">
      <div className="ed-dir">
        <aside className="ed-dir-rail">
          <div>
            <div className="ed-folio">MAKAO</div>
            <div className="ed-folio">
              {journal ? "Notebooks" : "Area Guides"}
            </div>
          </div>
          <div className="ed-copy">
            <p>
              {journal
                ? "Notes on 3D walkthroughs, honest pricing, natural materials, and preparing a house for guests."
                : "Four architectural regions where our listed villas, lofts, townhouses, and timber cabins sit."}
            </p>
          </div>
          {preview && (
            <Link to={preview.url} className="ed-dir-preview">
              <Photo key={preview.url} id={preview.pic} alt={preview.title} eager />
              <figcaption>
                {preview.line} — {preview.title}
              </figcaption>
            </Link>
          )}
        </aside>

        <section
          className="ed-dir-list"
          aria-label={journal ? "Notebooks" : "Area guides"}
        >
          {items.map((a, i) => (
            <Link
              to={a.url}
              key={a.url}
              className="ed-dir-row"
              onMouseEnter={() => setHovered(a.url)}
              onFocus={() => setHovered(a.url)}
            >
              <div>
                <span className="ed-dir-name">{a.title}</span>
                <span className="ed-dir-sub">{a.line}</span>
              </div>
              <span className="ed-dir-index">{num(i + 1)}</span>
            </Link>
          ))}
        </section>
      </div>
    </div>
  );
}

export function Article({ a, items }) {
  const index = items.indexOf(a);
  if (items === articles) return <Letter a={a} index={index} />;
  const next = items[(index + 1) % items.length];
  const path = "/destination";

  return (
    <div className="ed-page">
      <section className="ed-band">
        <div className="ed-s2-head">
          <div className="ed-folio-sm">
            <Link to={path}>{routes[path]}</Link>
          </div>
          <div className="ed-s2-title">
            <h1 className="ed-display">{a.title}</h1>
          </div>
          <div className="ed-num">{num(index + 1)}</div>
        </div>

        <div className="ed-meta">
          <span>
            Focus<strong>{a.line}</strong>
          </span>
          <span>
            Collection<strong>MAKAO Regional Guide</strong>
          </span>
          <span>
            Guide<strong>{num(index + 1)} / {num(items.length)}</strong>
          </span>
          <span>
            Listings<strong>Explore nearby homes</strong>
          </span>
        </div>

        <div className="ed-s2-stage ed-s2-two">
          <div className="ed-s2-copy ed-copy">
            {a.body.map((p) => (
              <p key={p}>{p}</p>
            ))}
            <div className="ed-actions">
              <Save id={a.slug} />
              <Action to="/homes">Browse homes</Action>
              <Action to={next.url}>Next · {next.title}</Action>
            </div>
          </div>
          <div className="ed-s2-hero">
            <Photo id={a.pic} alt={a.title} eager />
          </div>
        </div>
      </section>
    </div>
  );
}

function Letter({ a, index }) {
  const [b, c, d, e] = a.body;
  const next = articles[(index + 1) % articles.length];
  const secondary = ["kitchen", "bedroom", "courtyard", "villa"][index % 4];

  return (
    <article className="ed-page">
      <section className="ed-band">
        <div className="ed-s2-head">
          <div className="ed-folio-sm">
            <Link to="/journal">Notebooks</Link>
            <br />
            {a.line}
          </div>
          <div className="ed-s2-title">
            <h1 className="ed-display">{a.title}</h1>
          </div>
          <div className="ed-num">{num(index + 1)}</div>
        </div>

        <div className="ed-meta">
          <span>
            Section<strong>{a.line}</strong>
          </span>
          <span>
            Entry<strong>{num(index + 1)} of {num(articles.length)}</strong>
          </span>
          <span>
            Publication<strong>MAKAO Journal</strong>
          </span>
          <span>
            Topic<strong>Hosting &amp; Architecture</strong>
          </span>
        </div>

        <div className="ed-s2-stage ed-s2-two">
          <div className="ed-s2-copy ed-copy">
            <p>{b}</p>
          </div>
          <div className="ed-s2-hero">
            <Photo id={a.pic} alt={a.title} eager />
          </div>
        </div>
      </section>

      <section className="ed-band">
        <div className="ed-s3-top">
          <div className="ed-s3-wide">
            <Photo id={secondary} alt={a.title} />
          </div>
          <div className="ed-s3-col1 ed-copy">
            <p>{c}</p>
          </div>
          <div className="ed-s3-col2 ed-copy">
            <p>{e}</p>
            <p className="script" style={{ marginTop: 18 }}>
              MAKAO Editorial
            </p>
          </div>
        </div>

        <div className="ed-s3-bottom">
          <div className="ed-s3-statement">
            <p className="ed-lead">{d}</p>
          </div>
          <div className="ed-s3-square">
            <Link to={next.url} className="ed-dir-preview">
              <Photo id={next.pic} alt={next.title} />
              <figcaption>
                Next · {num(((index + 1) % articles.length) + 1)} {next.title}
              </figcaption>
            </Link>
          </div>
        </div>
      </section>
    </article>
  );
}

export function MapPage() {
  return <Estate />;
}

export function Gallery() {
  const { homes } = useStore();
  const [filter, set] = useState("All");
  const [index, show] = useState(null);

  const groups = {
    Exteriors: [
      ["villa", "Coastal limestone villa & infinity pool"],
      ["cabin", "Nordic timber cabin glowing at dusk"],
      ["courtyard", "Arched townhouse courtyard & plunge pool"],
    ],
    "Living & Kitchen": [
      ["loft", "Herringbone oak salon & plaster hearth"],
      ["kitchen", "Carrara marble kitchen & wisteria patio"],
    ],
    "Suites & Patios": [
      ["bedroom", "Limewash coastal bedroom suite"],
      ["courtyard", "Jasmine-shaded afternoon terrace"],
    ],
    Listings: homes.map((h) => [h.photos[0], `${h.name} — ${h.location}`]),
  };

  const list = groups[filter] || Object.values(groups).flat();

  return (
    <div className="ed-page">
      <section className="ed-band">
        <div className="ed-s1-head">
          <div className="ed-folio">
            Photo
            <br />
            Archive
          </div>
          <h1 className="ed-display">Houses in daylight</h1>
        </div>

        <div className="ed-meta">
          <span>
            Photographs<strong>{num(list.length)} selected</strong>
          </span>
          <span>
            Collection<strong>{filter}</strong>
          </span>
          <span>
            Format<strong>Architectural photography</strong>
          </span>
          <span>
            Viewing<strong>Click any frame</strong>
          </span>
        </div>

        <div
          className="filters"
          style={{ justifyContent: "flex-start", marginBottom: 32 }}
        >
          {["All", ...Object.keys(groups)].map((g) => (
            <button
              type="button"
              key={g}
              aria-pressed={filter === g}
              onClick={() => set(g)}
            >
              {g}
            </button>
          ))}
        </div>

        <div className="ed-contact-sheet">
          {list.map(([pic, title], i) => (
            <button
              type="button"
              key={`${title}-${i}`}
              className="ed-sheet-item"
              onClick={() => show(i)}
            >
              <Photo id={pic} alt={title} />
              <div className="ed-sheet-cap">
                <span>{title}</span>
                <span>{num(i + 1)}</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {index !== null && (
        <Viewer
          photos={list.map((v) => v[0])}
          captions={list.map((v) => v[1])}
          index={index}
          close={() => show(null)}
        />
      )}
    </div>
  );
}

export function Contact() {
  const [draft, set] = useState("");
  return (
    <div className="ed-page">
      <section className="ed-band">
        <div className="ed-s2-head">
          <div className="ed-folio-sm">
            Enquiries
            <br />
            &amp; Hosting
          </div>
          <div className="ed-s2-title">
            <h1 className="ed-display">Drop us a note</h1>
          </div>
          <div className="ed-num">01</div>
        </div>

        <div className="ed-meta">
          <span>
            Desk<strong>Via Brera 28, Milan</strong>
          </span>
          <span>
            Hosting<strong>hosts@makao-stays.example</strong>
          </span>
          <span>
            Guests<strong>stays@makao-stays.example</strong>
          </span>
          <span>
            Response<strong>Within 24 hours</strong>
          </span>
        </div>

        <div className="contact">
          <div className="ed-contact-info ed-copy">
            <div>
              <p>
                Interested in publishing your own villa, loft, townhouse, or BnB suite? Use our Host Studio to post directly with instant pricing calculators and a 3D walkthrough.
              </p>
            </div>
            <div>
              <p>
                For group reservations, longer seasonal stays, or photography questions, draft an enquiry note below to keep on your device.
              </p>
              <div className="ed-actions">
                <Action solid to="/post">Post a home</Action>
                <Action to="/pricing">Pricing &amp; fees</Action>
              </div>
            </div>
            <Photo id="courtyard" alt="Shaded townhouse courtyard at MAKAO" />
          </div>

          <form
            onChange={() => set("")}
            onSubmit={(e) => {
              e.preventDefault();
              set(
                Array.from(new FormData(e.currentTarget))
                  .map(([key, v]) => key + " — " + v)
                  .join("\n\n"),
              );
            }}
          >
            <h3>Begin your enquiry</h3>
            <p>
              Draft a local message to download on your device; nothing is transmitted externally.
            </p>
            <label>
              Name
              <input name="From" required pattern=".*\S.*" />
            </label>
            <label>
              Email
              <input name="Email" type="email" required />
            </label>
            <label>
              Topic
              <input
                name="Subject"
                defaultValue={
                  new URLSearchParams(location.search).get("subject") ||
                  "MAKAO enquiry"
                }
                required
              />
            </label>
            <label>
              Message
              <textarea required name="Message" rows="4" />
            </label>
            {draft ? (
              <a
                className="label solid"
                download="MAKAO-enquiry.txt"
                href={
                  "data:text/plain;charset=utf-8," + encodeURIComponent(draft)
                }
              >
                Download your note
              </a>
            ) : (
              <Action solid type="submit">
                Draft enquiry
              </Action>
            )}
          </form>
        </div>
      </section>
    </div>
  );
}
