import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { useStore } from "./store";
import {
  amenitiesList,
  finishPalettes,
  mediaPresets,
  tourPresets,
  euro,
} from "./data";
import {
  calculateStayQuote,
  plus,
  today,
  validateListingDraft,
} from "./utils/pricing";
import { Action, Photo } from "./ui";

const PROPERTY_TYPES = ["Villa", "Loft", "Cabin", "Townhouse", "BnB Suite"];

function makeDefaultDraft() {
  return {
    name: "",
    type: "Villa",
    location: "",
    host: "",
    line: "",
    copy: "",
    size: 160,
    max: 4,
    bedrooms: 2,
    bathrooms: 2,
    beds: "2 queen beds",
    feature: "Open-plan living & sunlit terrace",
    rate: 280,
    weekendSurcharge: 45,
    peakSurcharge: 75,
    cleaningFee: 90,
    serviceFeePct: 8,
    weeklyDiscount: 12,
    monthlyDiscount: 20,
    minNights: 2,
    tourPreset: "villa",
    finish: "oak-linen",
    photos: ["villa", "loft", "bedroom"],
    captions: [
      "Exterior view in natural daylight",
      "Living salon and open dining area",
      "Primary bedroom suite",
    ],
    amenities: ["3D Interior Tour", "Full Kitchen", "Fast Wi-Fi", "Private Terrace"],
  };
}

function resizeImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Unsupported image format."));
      img.onload = () => {
        const maxDim = 960;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function PostHome() {
  const { addListing, updateListing, getHomeBySlug, storageWarning } = useStore();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const editSlug = params.get("edit");
  const existing = editSlug ? getHomeBySlug(editSlug) : null;
  const isEditing = Boolean(existing && !existing.curated);

  const [draft, setDraft] = useState(makeDefaultDraft);
  const [customUrl, setCustomUrl] = useState("");
  const [uploadNote, setUploadNote] = useState("");
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isEditing && existing) {
      setDraft({
        name: existing.name || "",
        type: existing.type || "Villa",
        location: existing.location || "",
        host: existing.host || "",
        line: existing.line || "",
        copy: existing.copy || "",
        size: existing.size ?? 160,
        max: existing.max ?? 4,
        bedrooms: existing.bedrooms ?? 2,
        bathrooms: existing.bathrooms ?? 2,
        beds: existing.beds || "",
        feature: existing.feature || "",
        rate: existing.rate ?? 280,
        weekendSurcharge: existing.weekendSurcharge ?? 45,
        peakSurcharge: existing.peakSurcharge ?? 75,
        cleaningFee: existing.cleaningFee ?? 90,
        serviceFeePct: existing.serviceFeePct ?? 8,
        weeklyDiscount: existing.weeklyDiscount ?? 12,
        monthlyDiscount: existing.monthlyDiscount ?? 20,
        minNights: existing.minNights ?? 2,
        tourPreset: existing.tourPreset || "villa",
        finish: existing.finish || "oak-linen",
        photos: existing.photos?.length ? existing.photos : ["villa", "loft", "bedroom"],
        captions: existing.captions?.length
          ? existing.captions
          : [
              "Exterior view in natural daylight",
              "Living salon and open dining area",
              "Primary bedroom suite",
            ],
        amenities: existing.amenities || [],
      });
    } else {
      setDraft(makeDefaultDraft());
    }
    setErrors({});
  }, [editSlug, isEditing]);

  function setField(key, value) {
    setDraft((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  }

  function toggleAmenity(label) {
    setDraft((prev) => {
      const has = prev.amenities.includes(label);
      return {
        ...prev,
        amenities: has
          ? prev.amenities.filter((a) => a !== label)
          : [...prev.amenities, label],
      };
    });
  }

  function pickPresetPhoto(id) {
    setDraft((prev) => {
      const rest = prev.photos.filter((p) => p !== id);
      const next = [id, ...rest].slice(0, 3);
      return { ...prev, photos: next };
    });
  }

  function addExternalUrl() {
    const trimmed = customUrl.trim();
    if (!trimmed) return;
    if (!/^https?:\/\//i.test(trimmed)) {
      setUploadNote("Enter a full image URL starting with https:// or http://.");
      return;
    }
    setDraft((prev) => ({
      ...prev,
      photos: [trimmed, ...prev.photos.filter((p) => p !== trimmed)].slice(0, 3),
    }));
    setCustomUrl("");
    setUploadNote("Added photo URL as cover image.");
  }

  async function handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageFile(file);
      setDraft((prev) => ({
        ...prev,
        photos: [dataUrl, ...prev.photos].slice(0, 3),
      }));
      setUploadNote("Photo compressed and saved as cover image.");
    } catch (err) {
      setUploadNote(err.message || "Could not process image.");
    } finally {
      e.target.value = "";
    }
  }

  const sampleStart = useMemo(() => plus(today(), 14), []);
  const sampleEnd = useMemo(() => plus(sampleStart, Math.max(3, Number(draft.minNights) || 2)), [
    sampleStart,
    draft.minNights,
  ]);
  const sampleQuote = useMemo(
    () =>
      calculateStayQuote(
        {
          ...draft,
          name: draft.name || "Your listing",
          rate: Number(draft.rate) || 0,
          max: Number(draft.max) || 2,
          minNights: Number(draft.minNights) || 1,
        },
        {
          start: sampleStart,
          end: sampleEnd,
          adults: Math.min(2, Number(draft.max) || 2),
        },
      ),
    [draft, sampleStart, sampleEnd],
  );

  function handleSubmit(e) {
    e.preventDefault();
    const cleaned = {
      ...draft,
      name: draft.name.trim(),
      location: draft.location.trim(),
      host: draft.host.trim() || "Independent Host",
      line:
        draft.line.trim() ||
        `${draft.type} in ${draft.location.trim() || "a quiet neighbourhood"}`,
      copy: draft.copy.trim(),
      size: Number(draft.size),
      max: Number(draft.max),
      bedrooms: Number(draft.bedrooms),
      bathrooms: Number(draft.bathrooms),
      rate: Number(draft.rate),
      weekendSurcharge: Number(draft.weekendSurcharge) || 0,
      peakSurcharge: Number(draft.peakSurcharge) || 0,
      cleaningFee: Number(draft.cleaningFee) || 0,
      serviceFeePct: Number(draft.serviceFeePct) || 0,
      weeklyDiscount: Number(draft.weeklyDiscount) || 0,
      monthlyDiscount: Number(draft.monthlyDiscount) || 0,
      minNights: Number(draft.minNights) || 1,
    };

    const result = validateListingDraft(cleaned);
    if (!result.valid) {
      setErrors(result.errors);
      const firstKey = Object.keys(result.errors)[0];
      document.querySelector(`[data-field="${firstKey}"]`)?.focus();
      return;
    }

    if (isEditing && existing) {
      updateListing(existing.slug, cleaned);
      navigate(existing.url);
    } else {
      const saved = addListing(cleaned);
      navigate(saved.url);
    }
  }

  return (
    <div className="ed-page">
      <section className="ed-band">
        <div className="ed-s2-head">
          <div className="ed-folio-sm">
            Host Studio
            <br />
            {isEditing ? "Edit Listing" : "Publish a Stay"}
          </div>
          <div className="ed-s2-title">
            <h1 className="ed-display">
              {isEditing ? `Edit ${existing.name}` : "Post a home"}
            </h1>
          </div>
          <div className="ed-num">{isEditing ? "02" : "01"}</div>
        </div>

        <div className="ed-meta">
          <span>
            Storage<strong>Saved locally in this browser</strong>
          </span>
          <span>
            3D Interior<strong>Auto-generated from preset</strong>
          </span>
          <span>
            Pricing<strong>Upfront nightly &amp; fee rules</strong>
          </span>
          <span>
            Commission<strong>€0 to publish</strong>
          </span>
        </div>

        {storageWarning && (
          <p className="post-error" role="alert" style={{ marginBottom: 20 }}>
            Browser storage is full. Try choosing a preset photograph or a smaller image before saving.
          </p>
        )}

        <div className="post-grid">
          <form className="post-form" onSubmit={handleSubmit} noValidate>
            <div className="post-section" style={{ borderTop: 0, paddingTop: 0 }}>
              <h2>Property overview</h2>
              <div className="post-row-2">
                <label>
                  House or BnB title *
                  <input
                    data-field="name"
                    type="text"
                    placeholder="e.g. Casa del Ulivo"
                    value={draft.name}
                    onChange={(e) => setField("name", e.target.value)}
                  />
                  {errors.name && <span className="post-error">{errors.name}</span>}
                </label>

                <label>
                  Property type
                  <select
                    value={draft.type}
                    onChange={(e) => setField("type", e.target.value)}
                  >
                    {PROPERTY_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="post-row-2" style={{ marginTop: 16 }}>
                <label>
                  City / region *
                  <input
                    data-field="location"
                    type="text"
                    placeholder="e.g. Como, Italy"
                    value={draft.location}
                    onChange={(e) => setField("location", e.target.value)}
                  />
                  {errors.location && (
                    <span className="post-error">{errors.location}</span>
                  )}
                </label>

                <label>
                  Host name
                  <input
                    type="text"
                    placeholder="e.g. Giulia Moretti"
                    value={draft.host}
                    onChange={(e) => setField("host", e.target.value)}
                  />
                </label>
              </div>

              <label style={{ marginTop: 16 }}>
                One-line subtitle
                <input
                  type="text"
                  placeholder="Sunlit stone house with lake terrace and oak salon"
                  value={draft.line}
                  onChange={(e) => setField("line", e.target.value)}
                />
              </label>

              <label style={{ marginTop: 16 }}>
                Description *
                <textarea
                  data-field="copy"
                  rows="4"
                  placeholder="Describe the architecture, natural light, neighbourhood, and what guests will love..."
                  value={draft.copy}
                  onChange={(e) => setField("copy", e.target.value)}
                />
                {errors.copy && <span className="post-error">{errors.copy}</span>}
              </label>
            </div>

            <div className="post-section">
              <h2>Space &amp; capacity</h2>
              <div className="post-row-3">
                <label>
                  Floor area (m²) *
                  <input
                    data-field="size"
                    type="number"
                    min="15"
                    max="3000"
                    value={draft.size}
                    onChange={(e) => setField("size", e.target.value)}
                  />
                  {errors.size && <span className="post-error">{errors.size}</span>}
                </label>
                <label>
                  Max guests *
                  <input
                    data-field="max"
                    type="number"
                    min="1"
                    max="24"
                    value={draft.max}
                    onChange={(e) => setField("max", e.target.value)}
                  />
                  {errors.max && <span className="post-error">{errors.max}</span>}
                </label>
                <label>
                  Bedrooms *
                  <input
                    data-field="bedrooms"
                    type="number"
                    min="1"
                    max="16"
                    value={draft.bedrooms}
                    onChange={(e) => setField("bedrooms", e.target.value)}
                  />
                  {errors.bedrooms && (
                    <span className="post-error">{errors.bedrooms}</span>
                  )}
                </label>
              </div>
              <div className="post-row-3" style={{ marginTop: 16 }}>
                <label>
                  Bathrooms *
                  <input
                    data-field="bathrooms"
                    type="number"
                    min="1"
                    max="16"
                    step="0.5"
                    value={draft.bathrooms}
                    onChange={(e) => setField("bathrooms", e.target.value)}
                  />
                  {errors.bathrooms && (
                    <span className="post-error">{errors.bathrooms}</span>
                  )}
                </label>
                <label>
                  Bed configuration
                  <input
                    type="text"
                    placeholder="2 kings · 1 twin"
                    value={draft.beds}
                    onChange={(e) => setField("beds", e.target.value)}
                  />
                </label>
                <label>
                  Highlight feature
                  <input
                    type="text"
                    placeholder="Garden courtyard & fireplace"
                    value={draft.feature}
                    onChange={(e) => setField("feature", e.target.value)}
                  />
                </label>
              </div>
            </div>

            <div className="post-section">
              <h2>Pricing &amp; fee rules</h2>
              <div className="post-row-3">
                <label>
                  Base nightly rate (€) *
                  <input
                    data-field="rate"
                    type="number"
                    min="30"
                    max="25000"
                    value={draft.rate}
                    onChange={(e) => setField("rate", e.target.value)}
                  />
                  {errors.rate && <span className="post-error">{errors.rate}</span>}
                </label>
                <label>
                  Weekend extra / night (€)
                  <input
                    type="number"
                    min="0"
                    max="5000"
                    value={draft.weekendSurcharge}
                    onChange={(e) => setField("weekendSurcharge", e.target.value)}
                  />
                </label>
                <label>
                  Peak Jun–Sep extra (€)
                  <input
                    type="number"
                    min="0"
                    max="5000"
                    value={draft.peakSurcharge}
                    onChange={(e) => setField("peakSurcharge", e.target.value)}
                  />
                </label>
              </div>
              <div className="post-row-3" style={{ marginTop: 16 }}>
                <label>
                  Cleaning fee (€)
                  <input
                    data-field="cleaningFee"
                    type="number"
                    min="0"
                    max="2500"
                    value={draft.cleaningFee}
                    onChange={(e) => setField("cleaningFee", e.target.value)}
                  />
                  {errors.cleaningFee && (
                    <span className="post-error">{errors.cleaningFee}</span>
                  )}
                </label>
                <label>
                  Service fee (%)
                  <input
                    type="number"
                    min="0"
                    max="25"
                    value={draft.serviceFeePct}
                    onChange={(e) => setField("serviceFeePct", e.target.value)}
                  />
                </label>
                <label>
                  Minimum nights *
                  <input
                    data-field="minNights"
                    type="number"
                    min="1"
                    max="30"
                    value={draft.minNights}
                    onChange={(e) => setField("minNights", e.target.value)}
                  />
                  {errors.minNights && (
                    <span className="post-error">{errors.minNights}</span>
                  )}
                </label>
              </div>
              <div className="post-row-2" style={{ marginTop: 16 }}>
                <label>
                  Weekly discount (7+ nights, %)
                  <input
                    type="number"
                    min="0"
                    max="60"
                    value={draft.weeklyDiscount}
                    onChange={(e) => setField("weeklyDiscount", e.target.value)}
                  />
                </label>
                <label>
                  Monthly discount (28+ nights, %)
                  <input
                    type="number"
                    min="0"
                    max="70"
                    value={draft.monthlyDiscount}
                    onChange={(e) => setField("monthlyDiscount", e.target.value)}
                  />
                </label>
              </div>
            </div>

            <div className="post-section">
              <h2>Interactive 3D house configuration</h2>
              <div className="post-row-2">
                <label>
                  3D architecture preset
                  <select
                    value={draft.tourPreset}
                    onChange={(e) => setField("tourPreset", e.target.value)}
                  >
                    {tourPresets.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label} {p.pool ? "(with terrace pool)" : "(compact interior)"}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Default interior finish
                  <select
                    value={draft.finish}
                    onChange={(e) => setField("finish", e.target.value)}
                  >
                    {finishPalettes.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            <div className="post-section">
              <h2>Photography</h2>
              <p style={{ fontSize: 13, color: "var(--olive)", marginBottom: 8 }}>
                Select a curated photograph as the cover image, paste an image URL, or upload from your device.
              </p>
              <div className="preset-photos" role="group" aria-label="Curated cover photos">
                {mediaPresets.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className="preset-photo-btn"
                    aria-pressed={draft.photos[0] === m.id}
                    onClick={() => pickPresetPhoto(m.id)}
                  >
                    <Photo id={m.id} alt={m.label} />
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>

              <div className="post-row-2" style={{ marginTop: 18 }}>
                <label>
                  Add photo by URL
                  <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
                    <input
                      type="url"
                      placeholder="https://example.com/house.jpg"
                      value={customUrl}
                      onChange={(e) => setCustomUrl(e.target.value)}
                    />
                    <button type="button" className="label action" onClick={addExternalUrl}>
                      Use
                    </button>
                  </div>
                </label>
                <label>
                  Upload local image (JPEG/PNG)
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                  />
                </label>
              </div>
              {uploadNote && (
                <p style={{ fontSize: 12, color: "var(--olive)", marginTop: 8 }}>
                  {uploadNote}
                </p>
              )}
            </div>

            <div className="post-section">
              <h2>Amenities</h2>
              <div className="amenity-grid" role="group" aria-label="Select amenities">
                {amenitiesList.map((a) => (
                  <button
                    key={a}
                    type="button"
                    className="amenity-toggle"
                    aria-pressed={draft.amenities.includes(a)}
                    onClick={() => toggleAmenity(a)}
                  >
                    {draft.amenities.includes(a) ? "✓ " : "+ "}
                    {a}
                  </button>
                ))}
              </div>
            </div>

            <div className="ed-actions">
              <Action solid type="submit">
                {isEditing ? "Save changes" : "Publish listing"}
              </Action>
              <Link className="label action" to={isEditing && existing ? existing.url : "/homes"}>
                Cancel
              </Link>
            </div>
          </form>

          <aside className="post-preview-rail" aria-label="Live listing preview">
            <span className="label" style={{ color: "var(--vermilion)" }}>
              Live listing preview
            </span>
            <div style={{ marginTop: 12 }}>
              <Photo id={draft.photos[0]} alt={draft.name || "Listing preview"} eager />
            </div>
            <div className="post-preview-meta">
              {draft.type} · {draft.location || "Location pending"}
            </div>
            <h3>{draft.name || "Untitled residence"}</h3>
            <p style={{ fontSize: 14, color: "var(--olive)" }}>
              {draft.line ||
                `${draft.size || 0} m² · ${draft.bedrooms || 1} bd · ${draft.bathrooms || 1} ba · Up to ${draft.max || 1} guests`}
            </p>
            <div className="post-preview-quote">
              <div className="row">
                <span>Nightly base</span>
                <strong>{euro(draft.rate)}</strong>
              </div>
              {sampleQuote.ready ? (
                <>
                  <div className="row">
                    <span>{sampleQuote.length}-night subtotal</span>
                    <span>{euro(sampleQuote.baseSubtotal)}</span>
                  </div>
                  <div className="row">
                    <span>Cleaning fee</span>
                    <span>{euro(sampleQuote.cleaningFee)}</span>
                  </div>
                  <div className="row">
                    <span>Service fee ({sampleQuote.serviceFeePct}%)</span>
                    <span>{euro(sampleQuote.serviceFee)}</span>
                  </div>
                  <div className="row" style={{ borderTop: "1px solid var(--line)", paddingTop: 8, marginTop: 4 }}>
                    <strong>Sample total</strong>
                    <strong>{euro(sampleQuote.total)}</strong>
                  </div>
                </>
              ) : (
                <div className="row">
                  <span>Sample quote</span>
                  <span>Enter valid rate &amp; nights</span>
                </div>
              )}
            </div>
            <p style={{ fontSize: 12, color: "var(--olive)", marginTop: 14 }}>
              Published listings appear immediately in the directory, map, pricing table, booking flow, and 3D explorer. Saved in this browser only.
            </p>
          </aside>
        </div>
      </section>
    </div>
  );
}
