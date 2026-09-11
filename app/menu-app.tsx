/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck -- API response data is validated and normalized by /api/menu.
"use client"; /* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useRef, useState } from "react";
import type { Category, Product } from "./seed-data";
import "./hero.css";
type Props = {
  initialCategories: Category[];
  initialProducts: Product[];
  settings: Record<string, string>;
};
const money = (n: number) => `${new Intl.NumberFormat("tr-TR").format(n)} ₺`;
const PRODUCT_IMAGE_VERSION = "20260911-soft-drink-references";
const productImageSrc = (src: string) =>
  src?.startsWith("/products/")
    ? `${src}${src.includes("?") ? "&" : "?"}v=${PRODUCT_IMAGE_VERSION}`
    : src;
function openNow(hours?: string) {
  const ranges = [...(hours || "").matchAll(/(?:[01]?\d|2[0-3])[:.]\d{2}/g)];
  if (ranges.length < 2) return false;
  const toMinutes = (value: string) => {
    const [hour, minute] = value.replace(".", ":").split(":").map(Number);
    return hour * 60 + minute;
  };
  const start = toMinutes(ranges[0][0]);
  const end = toMinutes(ranges[1][0]);
  const [h, m] = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Istanbul",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(new Date())
    .split(":")
    .map(Number);
  const current = h * 60 + m;
  if (start === end) return true;
  return end > start
    ? current >= start && current < end
    : current >= start || current < end;
}
function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M21.6 12.2c0-.7-.1-1.5-.2-2.2H12v4.3h5.4a4.7 4.7 0 0 1-2 3v2.8h3.3c1.9-1.8 2.9-4.4 2.9-7.9Z"
      />
      <path
        fill="#34A853"
        d="M12 22c2.7 0 5-.9 6.7-2.4l-3.3-2.8c-.9.6-2.1 1-3.4 1-2.6 0-4.8-1.8-5.6-4.2H3v2.9A10 10 0 0 0 12 22Z"
      />
      <path
        fill="#FBBC05"
        d="M6.4 13.6A6 6 0 0 1 6.1 12c0-.6.1-1.1.3-1.6V7.5H3A10 10 0 0 0 3 16.5l3.4-2.9Z"
      />
      <path
        fill="#EA4335"
        d="M12 6.2c1.5 0 2.8.5 3.9 1.5l2.9-2.9A9.8 9.8 0 0 0 3 7.5l3.4 2.9c.8-2.4 3-4.2 5.6-4.2Z"
      />
    </svg>
  );
}
function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id="instagram-gradient" x1="2" y1="22" x2="22" y2="2">
          <stop stopColor="#ffdc80" />
          <stop offset=".35" stopColor="#f77737" />
          <stop offset=".68" stopColor="#c13584" />
          <stop offset="1" stopColor="#5851db" />
        </linearGradient>
      </defs>
      <rect
        x="2"
        y="2"
        width="20"
        height="20"
        rx="6"
        fill="url(#instagram-gradient)"
      />
      <rect
        x="6"
        y="6"
        width="12"
        height="12"
        rx="4"
        fill="none"
        stroke="#fff"
        strokeWidth="1.7"
      />
      <circle
        cx="12"
        cy="12"
        r="3"
        fill="none"
        stroke="#fff"
        strokeWidth="1.7"
      />
      <circle cx="17.2" cy="6.8" r="1" fill="#fff" />
    </svg>
  );
}
export default function MenuApp({
  initialCategories,
  initialProducts,
  settings,
}: Props) {
  const [cats, setCats] = useState(initialCategories),
    [products, setProducts] = useState(initialProducts),
    [s, setSettings] = useState(settings),
    [cat, setCat] = useState(String(initialCategories[0]?.id || 1)),
    [q, setQ] = useState(""),
    [selected, setSelected] = useState<Product | null>(null),
    [isOpen, setIsOpen] = useState(() => openNow(settings.hours)),
    categoryTouched = useRef(false);
  useEffect(() => {
    fetch(`/api/menu?v=${PRODUCT_IMAGE_VERSION}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        const activeCategories = d.categories.filter(
          (c: Category & { active?: number; deleted_at?: string }) =>
            c.active !== 0 && !c.deleted_at,
        );
        setCats(activeCategories);
        if (!categoryTouched.current && activeCategories[0])
          setCat(String(activeCategories[0].id));
        setProducts(
          d.products.filter(
            (p: Product & { deletedAt?: string }) => !p.deletedAt,
          ),
        );
        setSettings(d.settings);
      })
      .catch(() => {});
  }, []);
  useEffect(() => {
    const updateStatus = () => setIsOpen(openNow(s.hours));
    updateStatus();
    const timer = setInterval(updateStatus, 60000);
    return () => clearInterval(timer);
  }, [s.hours]);
  useEffect(() => {
    if (!selected) return;
    document.body.style.overflow = "hidden";
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", close);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", close);
    };
  }, [selected]);
  const shown = useMemo(
    () =>
      products.filter(
        (p) =>
          p.active &&
          (q
            ? p.name
                .toLocaleLowerCase("tr-TR")
                .includes(q.toLocaleLowerCase("tr-TR"))
            : String(p.categoryId) === cat),
      ),
    [products, q, cat],
  );
  return (
    <>
      <main className="phone">
        <header className="welcome">
          <img
            className="welcome-scene"
            src="/twins-hero-v4-preview.webp"
            alt="Aydınlık modern kafede latte ve su sunumu"
          />
          <div className="welcome-shade" />
          <div className="welcome-top">
            <span>İSTANBUL · ESENLER</span>
            <span className={`welcome-open ${isOpen ? "yes" : ""}`}>
              <i />
              {isOpen ? "Açık" : "Kapalı"}
            </span>
          </div>
          <div className="brand-stage" aria-label="TWINS CAFE">
            <span className="brand-line" />
            <b>Twins</b>
            <em>Cafe</em>
            <small>ORUÇREİS · ESENLER</small>
          </div>
          <div className="welcome-copy">
            <h1>{s.slogan || "Güzel anlar, Twins’te başlar."}</h1>
            <p>Molanın en güzel hâli, Twins’te.</p>
            <div className="welcome-actions">
              <a className="primary" href="#menu-start">
                Menüyü keşfet
              </a>
              <a
                href={s.directionsUrl || s.mapsUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="TWINS CAFE için yol tarifi al"
              >
                Yol Tarifi Al
              </a>
            </div>
          </div>
        </header>
        <section className="social-cards" aria-label="Sosyal bağlantılar">
          <a
            href={s.googleReviewUrl || s.mapsUrl}
            target="_blank"
            rel="noreferrer"
          >
            <GoogleIcon />
            <span>
              <small>GOOGLE</small>
              <b>Yorum yapmak için tıklayın</b>
            </span>
            <i>Yorum yap</i>
          </a>
          <a href={s.instagramUrl} target="_blank" rel="noreferrer">
            <InstagramIcon />
            <span>
              <small>INSTAGRAM</small>
              <b>@{s.instagram}</b>
            </span>
            <i>Takip et</i>
          </a>
        </section>
        <div className="menu-label">
          <span>MENÜ</span>
          <p>Bugün ne istersin?</p>
        </div>
        <nav className="catbar" aria-label="Menü kategorileri">
          {cats.map((c) => (
            <button
              key={c.id}
              className={cat === String(c.id) && !q ? "on" : ""}
              onClick={() => {
                categoryTouched.current = true;
                setCat(String(c.id));
                setQ("");
              }}
            >
              {c.name}
            </button>
          ))}
        </nav>
        <section className="searchbox" id="menu-start">
          <span>ARA</span>
          <input
            aria-label="Menüde ara"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Menüde ara..."
          />
        </section>
        <section className="list">
          <div className="list-head">
            <div>
              <small>{q ? "ARAMA SONUCU" : "KATEGORİ"}</small>
              <h1>
                {q
                  ? "Bulunan ürünler"
                  : cats.find((c) => String(c.id) === cat)?.name}
              </h1>
            </div>
            <b>{shown.length}</b>
          </div>
          {shown.map((p, index) => (
            <button
              className={`item ${p.soldOut ? "sold-out" : ""}`}
              style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
              key={p.id}
              onClick={() => setSelected(p)}
            >
              <img src={productImageSrc(p.image)} alt={p.alt} loading="lazy" />
              <span>
                <b>{p.name}</b>
                {p.description && <small>{p.description}</small>}
                {p.soldOut ? <em>Tükendi</em> : p.badge && <em>{p.badge}</em>}
              </span>
              <strong>{money(p.price)}</strong>
            </button>
          ))}
          {!shown.length && (
            <div className="nothing">Bu kategoride ürün bulunamadı.</div>
          )}
        </section>
        <footer>
          <div className="footer-brand">
            TWINS <span>CAFE</span>
          </div>
          <p>{s.address}</p>
          <p>{s.hours}</p>
          <div>
            <a href={`tel:${s.phone}`}>{s.phoneLabel}</a>
            <a href={s.instagramUrl}>@{s.instagram}</a>
            <a href={s.mapsUrl}>Google’da yorum yap</a>
          </div>
          <small>© {new Date().getFullYear()} TWINS CAFE</small>
        </footer>
      </main>
      {selected && (
        <div
          className="sheet-wrap"
          role="dialog"
          aria-modal="true"
          aria-label={`${selected.name} ürün detayı`}
          onClick={() => setSelected(null)}
        >
          <article className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-photo">
              <img src={productImageSrc(selected.image)} alt={selected.alt} />
              <button onClick={() => setSelected(null)} aria-label="Kapat">
                <span aria-hidden="true">×</span>
              </button>
              {selected.soldOut && <b>Tükendi</b>}
            </div>
            <div className="sheet-body">
              <small>
                {cats.find((c) => c.id === selected.categoryId)?.name}
              </small>
              <h2>{selected.name}</h2>
              <strong>{money(selected.price)}</strong>
              <p>
                {selected.description ||
                  "Ürün içeriği ve alerjen bilgisi için ekibimize danışabilirsiniz."}
              </p>
            </div>
          </article>
        </div>
      )}
    </>
  );
}
