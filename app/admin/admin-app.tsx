/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
"use client";
/* eslint-disable @typescript-eslint/no-explicit-any, @next/next/no-img-element */
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import "./admin-brand.css";

type Product = {
  id: number;
  name: string;
  price: number;
  categoryId: number;
  description?: string;
  allergens?: string;
  badge?: string;
  soldOut: boolean;
  active: boolean;
  deletedAt?: string | null;
  image: string;
  alt?: string;
  sort_order: number;
};
type NewProduct = {
  name: string;
  price: string;
  categoryId: string;
  description: string;
  allergens: string;
  badge: string;
  alt: string;
  active: boolean;
  soldOut: boolean;
  file?: File;
};
const emptyProduct = (categoryId = ""): NewProduct => ({
  name: "",
  price: "",
  categoryId,
  description: "",
  allergens: "",
  badge: "",
  alt: "",
  active: true,
  soldOut: false,
});
const PRODUCT_IMAGE_VERSION = "20260911-half-loaf-toast";
const productImageSrc = (src: string) =>
  src?.startsWith("/products/")
    ? `${src}${src.includes("?") ? "&" : "?"}v=${PRODUCT_IMAGE_VERSION}`
    : src;

export default function AdminApp({
  user,
  signout,
}: {
  user: { name: string; email: string };
  signout: string;
}) {
  const [data, setData] = useState<any>(null),
    [q, setQ] = useState(""),
    [categoryFilter, setCategoryFilter] = useState("all"),
    [tab, setTab] = useState("products"),
    [note, setNote] = useState(""),
    [showDeleted, setShowDeleted] = useState(false),
    [showCreate, setShowCreate] = useState(false),
    [creating, setCreating] = useState(false),
    [newProduct, setNewProduct] = useState<NewProduct>(emptyProduct());
  const dragItem = useRef<number | null>(null),
    dragOver = useRef<number | null>(null),
    [dragId, setDragId] = useState<number | null>(null),
    [categoryOverId, setCategoryOverId] = useState<number | null>(null);
  const load = () =>
    fetch("/api/menu?admin=1")
      .then(async (r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then(setData)
      .catch(() => setNote("Veriler yüklenemedi."));
  useEffect(() => {
    load();
  }, []);
  useEffect(() => {
    if (!showCreate) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowCreate(false);
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [showCreate]);
  const req = (method: string, body: any) =>
    fetch("/api/menu", {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  const save = async (id: number, patch: any, type = "product") => {
    const r = await req("PATCH", { type, id, data: patch });
    const out = await r.json().catch(() => ({}));
    setNote(r.ok ? "Değişiklik kaydedildi" : out.error || "İşlem başarısız");
    if (r.ok) await load();
    return r.ok;
  };
  const createCategory = async () => {
    const name = prompt("Yeni kategori adı")?.trim();
    if (!name) return;
    const r = await req("POST", { type: "category", name });
    setNote(r.ok ? "Kategori eklendi" : "Kategori eklenemedi");
    await load();
  };
  const editCategory = async (c: any) => {
    const name = prompt("Kategori adını düzenleyin", c.name)?.trim();
    if (name && name !== c.name) await save(c.id, { name }, "category");
  };
  const openCreate = () => {
    setNewProduct(
      emptyProduct(
        String(
          categoryFilter === "all"
            ? data.categories[0]?.id || ""
            : categoryFilter,
        ),
      ),
    );
    setShowCreate(true);
  };
  const uploadFile = async (file: File) => {
    const form = new FormData();
    form.set("file", file);
    const r = await fetch("/api/upload", { method: "POST", body: form }),
      out = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(out.error || "Görsel yüklenemedi");
    return out.url as string;
  };
  const createProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    setNote("Ürün ekleniyor…");
    try {
      const payload = {
        type: "product",
        name: newProduct.name.trim(),
        price: Number(newProduct.price),
        categoryId: Number(newProduct.categoryId),
        description: newProduct.description.trim(),
        allergens: newProduct.allergens.trim(),
        badge: newProduct.badge,
        alt: newProduct.alt.trim() || `${newProduct.name.trim()} görseli`,
        active: newProduct.active,
        soldOut: newProduct.soldOut,
      };
      const r = await req("POST", payload),
        out = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(out.error || "Ürün eklenemedi");
      if (newProduct.file) {
        const image = await uploadFile(newProduct.file);
        const ok = await save(Number(out.id), { image, alt: payload.alt });
        if (!ok) throw new Error("Ürün eklendi fakat görsel bağlanamadı");
      }
      setShowCreate(false);
      setNewProduct(emptyProduct());
      setNote("Ürün başarıyla eklendi");
      await load();
    } catch (error) {
      setNote(error instanceof Error ? error.message : "Ürün eklenemedi");
    } finally {
      setCreating(false);
    }
  };
  const upload = async (id: number, file?: File) => {
    if (!file) return;
    setNote("Görsel yükleniyor…");
    try {
      const url = await uploadFile(file);
      await save(id, { image: url });
      setNote("Görsel orijinal kalitesiyle güncellendi");
    } catch (error) {
      setNote(error instanceof Error ? error.message : "Görsel yüklenemedi");
    }
  };
  const uploadCategoryImage = async (id: number, file?: File) => {
    if (!file) return;
    setNote("Kategori görseli yükleniyor…");
    try {
      const url = await uploadFile(file);
      await save(id, { icon: url }, "category");
      setNote("Kategori görseli güncellendi");
    } catch (error) {
      setNote(
        error instanceof Error ? error.message : "Kategori görseli yüklenemedi",
      );
    }
  };
  const dragSort = async (type: "product" | "category") => {
    if (
      dragItem.current === null ||
      dragOver.current === null ||
      dragItem.current === dragOver.current
    ) {
      setDragId(null);
      return;
    }
    const key = type === "product" ? "products" : "categories",
      rows = [...data[key]].sort(
        (a: any, b: any) => (a.sort_order ?? a.id) - (b.sort_order ?? b.id),
      ),
      from = rows.findIndex((x: any) => x.id === dragItem.current),
      to = rows.findIndex((x: any) => x.id === dragOver.current);
    if (from < 0 || to < 0) {
      dragItem.current = null;
      dragOver.current = null;
      setDragId(null);
      return;
    }
    const next = [...rows];
    next.splice(to, 0, next.splice(from, 1)[0]);
    const items = next.map((x: any, i: number) => ({
      id: x.id,
      sortOrder: (i + 1) * 10,
    }));
    const r = await req("PATCH", { type: "reorder", entity: type, items });
    setNote(r.ok ? "Sıralama kaydedildi" : "Sıralama değiştirilemedi");
    dragItem.current = null;
    dragOver.current = null;
    setDragId(null);
    await load();
  };
  const categories = useMemo(
    () =>
      [...(data?.categories ?? [])].sort(
        (a: any, b: any) => (a.sort_order ?? a.id) - (b.sort_order ?? b.id),
      ),
    [data],
  );
  const categoryImage = (c: any) => {
    const product = data?.products?.find(
      (p: Product) => p.categoryId === c.id && !p.deletedAt && p.active,
    );
    return productImageSrc(
      c.icon?.startsWith("/")
        ? c.icon
        : product?.image || "/menu/fallback.webp",
    );
  };
  const saveCategoryOrder = async (next: any[]) => {
    setData((current: any) => ({
      ...current,
      categories: next.map((c: any, i: number) => ({
        ...c,
        sort_order: (i + 1) * 10,
      })),
    }));
    setNote("Kategori sırası kaydediliyor…");
    const items = next.map((c: any, i: number) => ({
        id: c.id,
        sortOrder: (i + 1) * 10,
      })),
      r = await req("PATCH", { type: "reorder", entity: "category", items });
    setNote(
      r.ok ? "Kategori sırası kaydedildi" : "Kategori sırası kaydedilemedi",
    );
    if (!r.ok) await load();
  };
  const dropCategory = async (targetId: number) => {
    const sourceId = dragItem.current;
    setDragId(null);
    setCategoryOverId(null);
    dragItem.current = null;
    if (sourceId === null || sourceId === targetId) return;
    const next = [...categories],
      from = next.findIndex((c) => c.id === sourceId),
      to = next.findIndex((c) => c.id === targetId);
    if (from < 0 || to < 0) return;
    next.splice(to, 0, next.splice(from, 1)[0]);
    await saveCategoryOrder(next);
  };
  const moveCategory = async (id: number, direction: -1 | 1) => {
    const from = categories.findIndex((c) => c.id === id),
      to = from + direction;
    if (from < 0 || to < 0 || to >= categories.length) return;
    const next = [...categories];
    [next[from], next[to]] = [next[to], next[from]];
    await saveCategoryOrder(next);
  };
  const list = useMemo(
    () =>
      data?.products?.filter((p: Product) => {
        if (!showDeleted && p.deletedAt) return false;
        if (categoryFilter !== "all" && p.categoryId !== Number(categoryFilter))
          return false;
        return p.name
          .toLocaleLowerCase("tr-TR")
          .includes(q.toLocaleLowerCase("tr-TR"));
      }) ?? [],
    [data, q, showDeleted, categoryFilter],
  );
  const titles: any = {
    products: "Ürün Yönetimi",
    categories: "Kategori Yönetimi",
    settings: "Site Ayarları",
    qr: "QR Kod",
  };
  return (
    <main className="admin">
      <aside>
        <div className="admin-logo">
          TWINS <small>CAFE YÖNETİM</small>
        </div>
        {[
          ["products", "Ürünler"],
          ["categories", "Kategoriler"],
          ["settings", "Site Ayarları"],
          ["qr", "QR Kod"],
        ].map((x) => (
          <button
            className={tab === x[0] ? "on" : ""}
            onClick={() => setTab(x[0])}
            key={x[0]}
          >
            {x[1]}
          </button>
        ))}
        <a href="/" target="_blank">
          Menüyü önizle
        </a>
        <a href={signout}>Çıkış yap</a>
      </aside>
      <section className="admin-main">
        <header>
          <div>
            <span>TWINS CAFE</span>
            <h1>{titles[tab]}</h1>
          </div>
          <p>{user.email}</p>
        </header>
        {note && (
          <div className="notice" role="status">
            {note}
          </div>
        )}
        {!data ? (
          <div>Veriler yükleniyor…</div>
        ) : tab === "products" ? (
          <>
            <div className="admin-tools">
              <input
                className="admin-search"
                placeholder="Ürün ara…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
              <select
                className="category-filter"
                aria-label="Kategoriye göre filtrele"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="all">Tüm kategoriler</option>
                {categories.map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <label className="show-deleted">
                <input
                  type="checkbox"
                  checked={showDeleted}
                  onChange={(e) => setShowDeleted(e.target.checked)}
                />{" "}
                Silinenleri göster
              </label>
              <button onClick={openCreate}>Yeni ürün ekle</button>
            </div>
            <div className="category-tabs" aria-label="Ürün kategorileri">
              <button
                className={categoryFilter === "all" ? "on" : ""}
                onClick={() => setCategoryFilter("all")}
              >
                Tümü
              </button>
              {categories.map((c: any) => (
                <button
                  key={c.id}
                  className={categoryFilter === String(c.id) ? "on" : ""}
                  onClick={() => setCategoryFilter(String(c.id))}
                >
                  {c.name}
                  <small>
                    {
                      data.products.filter(
                        (p: Product) => p.categoryId === c.id && !p.deletedAt,
                      ).length
                    }
                  </small>
                </button>
              ))}
            </div>
            <div className="products-container">
              {categories
                .filter(
                  (c: any) =>
                    categoryFilter === "all" || Number(categoryFilter) === c.id,
                )
                .map((c: any) => {
                  const catProducts = list
                    .filter((p: Product) => p.categoryId === c.id)
                    .sort(
                      (a: any, b: any) =>
                        (a.sort_order ?? a.id) - (b.sort_order ?? b.id),
                    );
                  if (catProducts.length === 0) return null;
                  return (
                    <div key={c.id} className="category-group">
                      <h2>
                        {c.name}
                        <small>{catProducts.length} ürün</small>
                      </h2>
                      <div className="table">
                        {catProducts.map((p: Product) => (
                          <article
                            key={p.id}
                            draggable
                            className={[
                              p.deletedAt ? "deleted" : "",
                              dragId === p.id ? "dragging" : "",
                            ]
                              .filter(Boolean)
                              .join(" ")}
                            onDragStart={() => {
                              dragItem.current = p.id;
                              setDragId(p.id);
                            }}
                            onDragOver={(e) => {
                              e.preventDefault();
                              dragOver.current = p.id;
                            }}
                            onDragEnd={() => dragSort("product")}
                          >
                            <span className="drag-handle">Sürükle</span>
                            <img
                              src={productImageSrc(p.image)}
                              alt={p.alt || `${p.name} görseli`}
                            />
                            <div className="product-fields">
                              <input
                                aria-label="Ürün adı"
                                className="name-edit"
                                value={p.name}
                                onChange={(e) =>
                                  setData((d: any) => ({
                                    ...d,
                                    products: d.products.map((x: Product) =>
                                      x.id === p.id
                                        ? { ...x, name: e.target.value }
                                        : x,
                                    ),
                                  }))
                                }
                              />
                              <select
                                aria-label={`${p.name} kategorisi`}
                                className="cat-edit"
                                value={p.categoryId}
                                onChange={(e) =>
                                  save(p.id, {
                                    category_id: Number(e.target.value),
                                  })
                                }
                              >
                                {categories.map((cat: any) => (
                                  <option key={cat.id} value={cat.id}>
                                    {cat.name}
                                  </option>
                                ))}
                              </select>
                              <textarea
                                aria-label={`${p.name} açıklaması`}
                                className="desc-edit"
                                placeholder="Açıklama girin…"
                                value={p.description ?? ""}
                                onChange={(e) =>
                                  setData((d: any) => ({
                                    ...d,
                                    products: d.products.map((x: Product) =>
                                      x.id === p.id
                                        ? { ...x, description: e.target.value }
                                        : x,
                                    ),
                                  }))
                                }
                                rows={3}
                              />
                            </div>
                            <div className="product-price">
                              <label>
                                <input
                                  aria-label={`${p.name} fiyatı`}
                                  min="0"
                                  type="number"
                                  value={p.price}
                                  onChange={(e) =>
                                    setData((d: any) => ({
                                      ...d,
                                      products: d.products.map((x: Product) =>
                                        x.id === p.id
                                          ? { ...x, price: +e.target.value }
                                          : x,
                                      ),
                                    }))
                                  }
                                />
                                <span>₺</span>
                              </label>
                              <button
                                className="save-btn"
                                onClick={() =>
                                  save(p.id, {
                                    name: p.name,
                                    price: p.price,
                                    description: p.description ?? "",
                                  })
                                }
                              >
                                Kaydet
                              </button>
                            </div>
                            <label className="upload-button">
                              Fotoğraf Seç
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) =>
                                  upload(p.id, e.target.files?.[0])
                                }
                              />
                            </label>
                            <div className="product-actions">
                              <button
                                onClick={() =>
                                  save(p.id, { active: p.active ? 0 : 1 })
                                }
                              >
                                {p.active ? "Pasif Yap" : "Aktif Yap"}
                              </button>
                              <button
                                onClick={() =>
                                  save(p.id, { sold_out: p.soldOut ? 0 : 1 })
                                }
                              >
                                {p.soldOut ? "Satışa Aç" : "Tükendi"}
                              </button>
                              <button
                                className="delete-btn"
                                onClick={() => {
                                  if (
                                    p.deletedAt ||
                                    confirm(`${p.name} ürünü silinsin mi?`)
                                  )
                                    save(p.id, {
                                      deleted_at: p.deletedAt
                                        ? null
                                        : new Date().toISOString(),
                                    });
                                }}
                              >
                                {p.deletedAt ? "Geri Al" : "Sil"}
                              </button>
                            </div>
                          </article>
                        ))}
                      </div>
                    </div>
                  );
                })}
              {list.length === 0 && (
                <div className="empty-state">Bu filtrede ürün bulunamadı.</div>
              )}
            </div>
          </>
        ) : tab === "categories" ? (
          <>
            <div className="admin-tools category-tools">
              <div>
                <b>Kategori sıralaması</b>
                <span>
                  Kartı tutup istediğiniz konuma sürükleyin. Bıraktığınızda
                  sıralama otomatik kaydedilir.
                </span>
              </div>
              <button onClick={createCategory}>Yeni kategori ekle</button>
            </div>
            <div className="category-sort-list">
              {categories.map((c: any, index: number) => {
                const count = data.products.filter(
                  (p: Product) => p.categoryId === c.id && !p.deletedAt,
                ).length;
                return (
                  <article
                    key={c.id}
                    draggable
                    className={[
                      dragId === c.id ? "dragging" : "",
                      categoryOverId === c.id && dragId !== c.id
                        ? "drag-over"
                        : "",
                      !c.active ? "inactive" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    onDragStart={(e) => {
                      dragItem.current = c.id;
                      setDragId(c.id);
                      e.dataTransfer.effectAllowed = "move";
                    }}
                    onDragEnter={() => setCategoryOverId(c.id)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = "move";
                      setCategoryOverId(c.id);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      dropCategory(c.id);
                    }}
                    onDragEnd={() => {
                      setDragId(null);
                      setCategoryOverId(null);
                      dragItem.current = null;
                    }}
                  >
                    <div
                      className="category-position"
                      aria-label={`${index + 1}. sıra`}
                    >
                      <i className="category-grip" aria-hidden="true">
                        <b />
                        <b />
                        <b />
                        <b />
                        <b />
                        <b />
                      </i>
                      <small>Tut ve sürükle</small>
                    </div>
                    <img
                      src={categoryImage(c)}
                      alt={`${c.name} kategori görseli`}
                    />
                    <div className="category-info">
                      <h2>{c.name}</h2>
                      <p>{count} ürün</p>
                      <span
                        className={c.active ? "status-active" : "status-passive"}
                      >
                        {c.active ? "Menüde aktif" : "Menüde pasif"}
                      </span>
                    </div>
                    <div
                      className="category-order-buttons"
                      aria-label={`${c.name} sıralama kontrolleri`}
                    >
                      <button
                        disabled={index === 0}
                        onClick={() => moveCategory(c.id, -1)}
                      >
                        Yukarı
                      </button>
                      <button
                        disabled={index === categories.length - 1}
                        onClick={() => moveCategory(c.id, 1)}
                      >
                        Aşağı
                      </button>
                    </div>
                    <div className="category-actions">
                      <label className="category-upload">
                        Görsel değiştir
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) =>
                            uploadCategoryImage(c.id, e.target.files?.[0])
                          }
                        />
                      </label>
                      <button onClick={() => editCategory(c)}>Adını düzenle</button>
                      <button
                        onClick={() =>
                          save(c.id, { active: c.active ? 0 : 1 }, "category")
                        }
                      >
                        {c.active ? "Pasif yap" : "Aktif yap"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        ) : tab === "settings" ? (
          <Settings
            data={data.settings}
            onSave={async (v: any) => {
              await req("PATCH", { type: "settings", data: v });
              await load();
            }}
          />
        ) : (
          <Qr />
        )}
      </section>
      {showCreate && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowCreate(false);
          }}
        >
          <form
            className="product-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-product-title"
            onSubmit={createProduct}
          >
            <header>
              <div>
                <span>YENİ ÜRÜN</span>
                <h2 id="new-product-title">Ürün bilgileri</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                aria-label="Pencereyi kapat"
              >
                Kapat
              </button>
            </header>
            <div className="modal-grid">
              <label>
                <span>Ürün adı</span>
                <input
                  value={newProduct.name}
                  onChange={(e) =>
                    setNewProduct({ ...newProduct, name: e.target.value })
                  }
                  minLength={2}
                  maxLength={120}
                  required
                  autoFocus
                />
              </label>
              <label>
                <span>Kategori</span>
                <select
                  value={newProduct.categoryId}
                  onChange={(e) =>
                    setNewProduct({ ...newProduct, categoryId: e.target.value })
                  }
                  required
                >
                  <option value="" disabled>
                    Kategori seçin
                  </option>
                  {categories.map((c: any) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Fiyat</span>
                <div className="price-input">
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={newProduct.price}
                    onChange={(e) =>
                      setNewProduct({ ...newProduct, price: e.target.value })
                    }
                    required
                  />
                  <b>₺</b>
                </div>
              </label>
              <label>
                <span>Rozet</span>
                <select
                  value={newProduct.badge}
                  onChange={(e) =>
                    setNewProduct({ ...newProduct, badge: e.target.value })
                  }
                >
                  <option value="">Rozet yok</option>
                  <option value="Yeni">Yeni</option>
                  <option value="Çok Sevilen">Çok Sevilen</option>
                </select>
              </label>
              <label className="wide">
                <span>Kısa açıklama</span>
                <textarea
                  rows={3}
                  value={newProduct.description}
                  onChange={(e) =>
                    setNewProduct({
                      ...newProduct,
                      description: e.target.value,
                    })
                  }
                  placeholder="Ürünü kısa ve anlaşılır biçimde açıklayın"
                />
              </label>
              <label className="wide">
                <span>Alerjen bilgisi</span>
                <input
                  value={newProduct.allergens}
                  onChange={(e) =>
                    setNewProduct({ ...newProduct, allergens: e.target.value })
                  }
                  placeholder="Bilgi yoksa boş bırakın"
                />
              </label>
              <label className="wide">
                <span>Görsel</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    setNewProduct({ ...newProduct, file: e.target.files?.[0] })
                  }
                />
                <small>Seçilen dosya kalite kaybı uygulanmadan yüklenir.</small>
              </label>
              <label className="wide">
                <span>Görsel açıklaması</span>
                <input
                  value={newProduct.alt}
                  onChange={(e) =>
                    setNewProduct({ ...newProduct, alt: e.target.value })
                  }
                  placeholder="Örnek: Beyaz fincanda cappuccino"
                />
              </label>
              <div className="modal-switches wide">
                <label>
                  <input
                    type="checkbox"
                    checked={newProduct.active}
                    onChange={(e) =>
                      setNewProduct({ ...newProduct, active: e.target.checked })
                    }
                  />{" "}
                  Menüde aktif göster
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={newProduct.soldOut}
                    onChange={(e) =>
                      setNewProduct({
                        ...newProduct,
                        soldOut: e.target.checked,
                      })
                    }
                  />{" "}
                  Tükendi olarak işaretle
                </label>
              </div>
            </div>
            <footer>
              <button type="button" onClick={() => setShowCreate(false)}>
                Vazgeç
              </button>
              <button className="primary" disabled={creating}>
                {creating ? "Kaydediliyor…" : "Ürünü Kaydet"}
              </button>
            </footer>
          </form>
        </div>
      )}
    </main>
  );
}

function Settings({ data, onSave }: { data: any; onSave: (v: any) => void }) {
  const [v, setV] = useState(data);
  return (
    <div className="form">
      {[
        ["name", "İşletme adı"],
        ["slogan", "Slogan"],
        ["phoneLabel", "Telefon"],
        ["address", "Adres"],
        ["instagram", "Instagram kullanıcı adı"],
        ["instagramUrl", "Instagram buton bağlantısı"],
        ["googleReviewUrl", "Google yorum buton bağlantısı"],
        ["directionsUrl", "Yol Tarifi Al buton bağlantısı"],
        ["mapsUrl", "Genel harita bağlantısı"],
        ["hours", "Çalışma saatleri"],
      ].map((x) => (
        <label key={x[0]}>
          <span>{x[1]}</span>
          <input
            value={v[x[0]] || ""}
            onChange={(e) => setV({ ...v, [x[0]]: e.target.value })}
          />
        </label>
      ))}
      <button onClick={() => onSave(v)}>Ayarları Kaydet</button>
    </div>
  );
}
function Qr() {
  const [url, setUrl] = useState("https://twinscafe.csrqrmenu.com"),
    base = `https://api.qrserver.com/v1/create-qr-code/?size=1200x1200&ecc=H&margin=24&color=2B211D&bgcolor=FFFDF8&data=${encodeURIComponent(url)}`;
  return (
    <div className="qr">
      <label>
        Menü adresi
        <input value={url} onChange={(e) => setUrl(e.target.value)} />
      </label>
      <img src={base} alt="TWINS CAFE menü QR kodu" />
      <div>
        <a href={base}>PNG İndir</a>
        <a href={`${base}&format=svg`}>SVG İndir</a>
      </div>
    </div>
  );
}
