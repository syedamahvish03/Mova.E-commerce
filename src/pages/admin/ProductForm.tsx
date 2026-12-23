import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useCatalogStore, slugify } from "@/store/catalogStore";
import { useShop } from "@/store/ShopContext";
import type { AdminProduct, PublishStatus } from "@/lib/types/admin";
import type { Gender, Occasion, Product } from "@/lib/types";
import { MATERIALS, OCCASIONS, SIZES, STYLES } from "@/lib/data/catalog";
import {
  AdminField,
  AdminSelect,
  AdminToggle,
  AdminEmpty,
  PageHeader,
  SectionCard,
} from "@/components/admin/ui";
import { ImageManager } from "@/components/admin/ImageManager";
import { IconCheck, IconClose } from "@/components/ui/icons";
import { cn } from "@/utils/cn";

/* ————————————————————————————————————————————————
   MOVA Atelier · add / edit product
   The complete piece form: identity, imagery (multiple),
   pricing, materials, sizes & per-size inventory,
   merchandising and visibility. Saves into the shared
   catalogue store — published pieces appear in the
   customer storefront immediately.
   ———————————————————————————————————————————————— */

interface FormState {
  name: string;
  subtitle: string;
  productType: string;
  description: string;
  story: string;
  category: string;
  gender: Gender;
  collectionIds: string[];
  price: string;
  compareAt: string;
  hsnCode: string;
  gstRatePercent: string;
  indiaRetailPriceInr: string;
  packedWeightGrams: string;
  packedLengthCm: string;
  packedWidthCm: string;
  packedHeightCm: string;
  materials: string[];
  colors: { id: string; name: string; hex: string }[];
  occasions: Occasion[];
  styles: string[];
  sizes: string[];
  inventory: Record<string, string>;
  sku: string;
  fitNote: string;
  detailsText: string;
  flags: { isNew: boolean; isSignature: boolean; isLimited: boolean; bestseller: boolean; madeToOrder: boolean };
  status: PublishStatus;
  images: string[];
  primary: number;
}

const EMPTY: FormState = {
  name: "",
  subtitle: "",
  productType: "",
  description: "",
  story: "",
  category: "loafers",
  gender: "women",
  collectionIds: [],
  price: "",
  compareAt: "",
  hsnCode: "",
  gstRatePercent: "",
  indiaRetailPriceInr: "",
  packedWeightGrams: "",
  packedLengthCm: "",
  packedWidthCm: "",
  packedHeightCm: "",
  materials: [],
  colors: [{ id: "", name: "", hex: "#8a7354" }],
  occasions: [],
  styles: [],
  sizes: [],
  inventory: {},
  sku: "",
  fitNote: "",
  detailsText: "",
  flags: { isNew: false, isSignature: false, isLimited: false, bestseller: false, madeToOrder: false },
  status: "draft",
  images: [],
  primary: 0,
};

const fromProduct = (p: AdminProduct): FormState => ({
  name: p.name,
  subtitle: p.subtitle,
  productType: p.productType ?? "",
  description: p.description,
  story: p.story ?? "",
  category: p.category,
  gender: p.gender,
  collectionIds: [],
  price: String(p.price),
  compareAt: p.compareAtPrice ? String(p.compareAtPrice) : "",
  hsnCode: p.hsnCode ?? "",
  gstRatePercent: p.gstRateBps === undefined ? "" : String(p.gstRateBps / 100),
  indiaRetailPriceInr: p.indiaRetailPriceInr === undefined ? "" : String(p.indiaRetailPriceInr),
  packedWeightGrams: p.packedWeightGrams === undefined ? "" : String(p.packedWeightGrams),
  packedLengthCm: p.packedLengthCm === undefined ? "" : String(p.packedLengthCm),
  packedWidthCm: p.packedWidthCm === undefined ? "" : String(p.packedWidthCm),
  packedHeightCm: p.packedHeightCm === undefined ? "" : String(p.packedHeightCm),
  materials: [...p.materials],
  colors: p.colors.map((c) => ({ ...c })),
  occasions: [...p.occasions],
  styles: [...p.style],
  sizes: [...p.sizes],
  inventory: Object.fromEntries(p.sizes.map((s) => [s, String(p.inventory?.[s] ?? 0)])),
  sku: p.sku,
  fitNote: p.fitNote ?? "",
  detailsText: p.details.join("\n"),
  flags: {
    isNew: !!p.isNew,
    isSignature: !!p.isSignature,
    isLimited: !!p.isLimited,
    bestseller: !!p.bestseller,
    madeToOrder: !!p.madeToOrder,
  },
  status: p.status,
  images: [...p.images],
  primary: 0,
});

export function ProductForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { pushToast } = useShop();
  const products = useCatalogStore((s) => s.products);
  const categories = useCatalogStore((s) => s.categories);
  const collections = useCatalogStore((s) => s.collections);
  const settings = useCatalogStore((s) => s.settings);
  const { addProduct, updateProduct } = useCatalogStore();

  const editing = useMemo(
    () => products.find((p) => p.id === id) ?? null,
    [products, id]
  );

  const [form, setForm] = useState<FormState>(() =>
    editing ? { ...fromProduct(editing), collectionIds: collections.filter((c) => c.productIds.includes(editing.id)).map((c) => c.id) } : EMPTY
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [newMaterial, setNewMaterial] = useState("");
  const [saving, setSaving] = useState(false);

  if (id && !editing) {
    return (
      <AdminEmpty
        title="Piece not found"
        body="This product isn't in the catalogue. It may have been removed."
        action={{ label: "Back to products", onClick: () => navigate("/admin/products") }}
      />
    );
  }

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => {
      const next = { ...e };
      delete next[key as string];
      return next;
    });
  };

  const setFlag = (key: keyof FormState["flags"], value: boolean) =>
    setForm((f) => ({ ...f, flags: { ...f.flags, [key]: value } }));

  const toggleIn = (key: "materials" | "occasions" | "styles" | "sizes", value: string) =>
    setForm((f) => {
      const list = f[key] as string[];
      return {
        ...f,
        [key]: list.includes(value) ? list.filter((v) => v !== value) : [...list, value],
        ...(key === "sizes"
          ? {
              inventory: list.includes(value)
                ? Object.fromEntries(Object.entries(f.inventory).filter(([s]) => s !== value))
                : { ...f.inventory, [value]: "0" },
            }
          : {}),
      };
    });

  const toggleCollection = (cid: string) =>
    setForm((f) => ({
      ...f,
      collectionIds: f.collectionIds.includes(cid)
        ? f.collectionIds.filter((c) => c !== cid)
        : [...f.collectionIds, cid],
    }));

  const addMaterial = () => {
    const m = newMaterial.trim();
    if (!m) return;
    if (!form.materials.includes(m)) set("materials", [...form.materials, m]);
    setNewMaterial("");
  };

  const setColor = (i: number, patch: Partial<FormState["colors"][number]>) =>
    setForm((f) => ({
      ...f,
      colors: f.colors.map((c, idx) => (idx === i ? { ...c, ...patch } : c)),
    }));

  const validate = (): Record<string, string> => {
    const e: Record<string, string> = {};
    if (form.name.trim().length < 3) e.name = "Give the piece a proper name (3+ characters).";
    if (!form.subtitle.trim()) e.subtitle = "A short line for the product card.";
    if (!form.description.trim()) e.description = "Describe the piece as the house would.";
    const price = Number(form.price);
    if (!form.price.trim() || Number.isNaN(price) || price <= 0)
      e.price = "Enter a price above zero.";
    if (form.compareAt && (Number.isNaN(Number(form.compareAt)) || Number(form.compareAt) <= price))
      e.compareAt = "The compare-at price should sit above the price.";
    if (form.colors.filter((c) => c.name.trim()).length === 0)
      e.colors = "At least one colour is required.";
    if (form.sizes.length === 0) e.sizes = "Select at least one size.";
    for (const size of form.sizes) {
      const raw = form.inventory[size] ?? "0";
      if (!/^\d+$/.test(raw.trim()) || !Number.isSafeInteger(Number(raw)) || Number(raw) < 0) {
        e.inventory = "Enter a whole number of zero or more for every size.";
        break;
      }
    }
    if (form.images.length === 0) e.images = "Add at least one photograph.";
    if (form.hsnCode.trim() && !/^\\d{4,8}$/.test(form.hsnCode.trim())) e.hsnCode = "Enter a 4–8 digit HSN code.";
    if (form.gstRatePercent.trim() && (!Number.isFinite(Number(form.gstRatePercent)) || ![5, 18].includes(Number(form.gstRatePercent)))) e.gstRatePercent = "Use only the confirmed 5% or 18% footwear GST rate.";
    if (form.indiaRetailPriceInr.trim() && (!Number.isFinite(Number(form.indiaRetailPriceInr)) || Number(form.indiaRetailPriceInr) <= 0)) e.indiaRetailPriceInr = "Enter a positive INR retail price.";
    const parcelValues = [form.packedWeightGrams, form.packedLengthCm, form.packedWidthCm, form.packedHeightCm];
    if (parcelValues.some(Boolean) && parcelValues.some((value) => !value.trim() || !Number.isFinite(Number(value)) || Number(value) <= 0)) e.parcel = "Enter all four positive packed-parcel measurements, or leave all blank.";
    if (form.materials.length === 0) e.materials = "Choose at least one material.";
    return e;
  };

  const save = async (statusOverride?: PublishStatus) => {
    if (saving) return;
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      pushToast("A few fields need attention", "Review the highlighted sections", "neutral");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const total = form.sizes.reduce(
      (a, s) => a + (parseInt(form.inventory[s] ?? "0", 10) || 0),
      0
    );
    const inventory: Record<string, number> = Object.fromEntries(
      form.sizes.map((s) => [s, parseInt(form.inventory[s] ?? "0", 10) || 0])
    );
    const availability: Product["availability"] = form.flags.madeToOrder
      ? "made-to-order"
      : total <= 0
      ? "out-of-stock"
      : total <= settings.autoLowStockAt
      ? "low-stock"
      : "in-stock";

    let status: PublishStatus = statusOverride ?? form.status;
    if (status === "published" && total === 0 && !form.flags.madeToOrder) {
      status = "out-of-stock";
      pushToast("Published as out of stock", "No pairs across selected sizes", "neutral");
    }

    const colors = form.colors
      .filter((c) => c.name.trim())
      .map((c) => ({
        id: slugify(c.name) || c.hex.replace("#", ""),
        name: c.name.trim(),
        hex: c.hex,
      }));

    const slugBase = editing
      ? editing.slug
      : (() => {
          const base = slugify(form.name);
          let slug = base;
          let n = 2;
          while (products.some((p) => p.slug === slug)) slug = `${base}-${n++}`;
          return slug;
        })();

    const product: Product = {
      id: editing?.id ?? `p${Date.now()}`,
      slug: slugBase,
      name: form.name.trim(),
      subtitle: form.subtitle.trim(),
      category: form.category,
      gender: form.gender,
      price: Math.round(Number(form.price)),
      compareAtPrice: form.compareAt ? Math.round(Number(form.compareAt)) : undefined,
      hsnCode: form.hsnCode.trim() || undefined,
      gstRateBps: form.gstRatePercent.trim() ? Math.round(Number(form.gstRatePercent) * 100) : undefined,
      indiaRetailPriceInr: form.indiaRetailPriceInr.trim() ? Math.round(Number(form.indiaRetailPriceInr) * 100) / 100 : undefined,
      packedWeightGrams: form.packedWeightGrams.trim() ? Number(form.packedWeightGrams) : undefined,
      packedLengthCm: form.packedLengthCm.trim() ? Number(form.packedLengthCm) : undefined,
      packedWidthCm: form.packedWidthCm.trim() ? Number(form.packedWidthCm) : undefined,
      packedHeightCm: form.packedHeightCm.trim() ? Number(form.packedHeightCm) : undefined,
      colors,
      sizes: [...form.sizes].sort((a, b) => parseInt(a) - parseInt(b)),
      materials: form.materials,
      description: form.description.trim(),
      details: form.detailsText.split("\n").map((s) => s.trim()).filter(Boolean),
      story: form.story.trim() || undefined,
      images: form.primary > 0
        ? [form.images[form.primary], ...form.images.filter((_, index) => index !== form.primary)]
        : form.images,
      occasions: form.occasions,
      style: form.styles,
      availability,
      fitNote: form.fitNote.trim() || undefined,
      isNew: form.flags.isNew || undefined,
      isLimited: form.flags.isLimited || undefined,
      isSignature: form.flags.isSignature || undefined,
      madeToOrder: form.flags.madeToOrder || undefined,
      rating: editing?.rating ?? 4.6,
      reviews: editing?.reviews ?? 0,
    };

    const extra: Partial<AdminProduct> = {
      status,
      sku: form.sku.trim() || `MV-${product.id.toUpperCase()}`,
      productType: form.productType.trim() || undefined,
      inventory,
      bestseller: form.flags.bestseller || undefined,
    };

    setSaving(true);
    try {
    if (editing) {
      await updateProduct(editing.id, { ...product, ...extra });
      /* keep the piece in its collections */
      const removed = collections
        .filter((c) => c.productIds.includes(editing.id) && !form.collectionIds.includes(c.id))
        .map((c) => ({
          id: c.id,
          productIds: c.productIds.filter((pid) => pid !== editing.id),
        }));
      const added = collections
        .filter((c) => !c.productIds.includes(editing.id) && form.collectionIds.includes(c.id))
        .map((c) => ({ id: c.id, productIds: [...c.productIds, editing.id] }));
      await Promise.all([...removed, ...added].map(({ id: cid, productIds }) =>
        useCatalogStore.getState().updateCollection(cid, { productIds })
      ));
      pushToast("Piece updated", product.name);
    } else {
      await addProduct(product, extra);
      await Promise.all(form.collectionIds.map((cid) => {
        const c = collections.find((x) => x.id === cid);
        return c
          ? useCatalogStore.getState().updateCollection(cid, { productIds: [...c.productIds, product.id] })
          : Promise.resolve();
      }));
      pushToast(
        status === "published" || status === "out-of-stock"
          ? "Piece added to the catalogue"
          : "Piece saved as a draft",
        product.name
      );
    }

    navigate("/admin/products");
    } catch (error) {
      pushToast(
        "Product could not be saved",
        error instanceof Error ? error.message : "Check your connection and try again.",
        "neutral"
      );
    } finally {
      setSaving(false);
    }
  };

  const totalPairs = form.sizes.reduce(
    (a, s) => a + (parseInt(form.inventory[s] ?? "0", 10) || 0),
    0
  );

  return (
    <div className="space-y-8">
      <PageHeader
        label={editing ? `Atelier · Editing ${editing.sku}` : "Atelier · New piece"}
        title={editing ? "Edit product" : "Add product"}
        actions={
          <>
            <Link
              to={editing ? `/admin/products/${editing.id}/preview` : "/admin/products"}
              className="border border-linedark px-6 py-4 text-[10.5px] uppercase tracking-[0.2em] text-espresso transition-colors hover:border-espresso"
            >
              {editing ? "Preview" : "Cancel"}
            </Link>
            <button
              onClick={() => void save("draft")}
              disabled={saving}
              className="border border-linedark px-6 py-4 text-[10.5px] uppercase tracking-[0.2em] text-espresso transition-colors hover:border-espresso disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save as draft"}
            </button>
            <button
              onClick={() => void save("published")}
              disabled={saving}
              className="bg-espresso px-7 py-4 text-[10.5px] font-medium uppercase tracking-[0.2em] text-ivory transition-colors hover:bg-bark disabled:opacity-50"
            >
              {saving ? "Saving…" : editing && editing.status === "published" ? "Save & publish" : "Publish"}
            </button>
          </>
        }
      />

      <div className="grid gap-8 xl:grid-cols-[1.6fr_1fr]">
        {/* Main column */}
        <div className="space-y-8">
          <SectionCard title="Product information" hint="How the piece reads in the house.">
            <div className="space-y-5">
              <AdminField label="Product name" value={form.name} onChange={(v) => set("name", v)} error={errors.name} placeholder="Vittoria Penny Loafer" />
              <AdminField label="Short description" value={form.subtitle} onChange={(v) => set("subtitle", v)} error={errors.subtitle} placeholder="Hand-burnished suede, soft-padded saddle" />
              <div className="grid gap-5 sm:grid-cols-2">
                <AdminSelect
                  label="Category"
                  value={form.category}
                  onChange={(v) => set("category", v)}
                  options={categories.map((c) => ({ value: c.id, label: c.label }))}
                />
                <AdminSelect
                  label="Gender"
                  value={form.gender}
                  onChange={(v) => set("gender", v as Gender)}
                  options={[
                    { value: "women", label: "Women" },
                    { value: "men", label: "Men" },
                    { value: "unisex", label: "Unisex" },
                  ]}
                />
              </div>
              <AdminField label="Product type" value={form.productType} onChange={(v) => set("productType", v)} hint="Optional — e.g. Penny loafer, Court sneaker, Evening pump." placeholder="Penny loafer" />
              <AdminField label="Description" value={form.description} onChange={(v) => set("description", v)} error={errors.description} textarea rows={5} placeholder="A quiet interpretation of the classic…" />
              <AdminField label="Product story" value={form.story} onChange={(v) => set("story", v)} textarea rows={4} hint="Optional — shown as the editorial layer on the product page." />
              <AdminField label="Craftsmanship details" value={form.detailsText} onChange={(v) => set("detailsText", v)} textarea rows={3} hint="One detail per line." />
            </div>
          </SectionCard>

          <SectionCard title="Photography" hint="Multiple images, in the order customers see them.">
            <ImageManager
              images={form.images}
              primary={form.primary}
              onChange={(images, primary) => setForm((f) => ({ ...f, images, primary }))}
            />
            {errors.images && <p className="mt-3 text-[11.5px] font-light text-[#8a4030]">{errors.images}</p>}
          </SectionCard>

          <SectionCard title="Materials, colour & finish" hint="What the piece is made of.">
            <div className="space-y-6">
              <div>
                <p className="label-caps text-espresso/50">Materials {errors.materials && <span className="text-[#8a4030]">· {errors.materials}</span>}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {MATERIALS.map((m) => (
                    <Chip key={m} label={m} active={form.materials.includes(m)} onClick={() => toggleIn("materials", m)} />
                  ))}
                  {form.materials.filter((m) => !MATERIALS.includes(m)).map((m) => (
                    <Chip key={m} label={m} active onClick={() => toggleIn("materials", m)} />
                  ))}
                </div>
                <div className="mt-3 flex gap-2">
                  <input
                    value={newMaterial}
                    onChange={(e) => setNewMaterial(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addMaterial())}
                    placeholder="Add a material…"
                    className="flex-1 border border-linedark bg-parchment px-4 py-2.5 text-[13px] font-light text-espresso placeholder:text-espresso/35 focus:border-espresso focus:outline-none"
                  />
                  <button onClick={addMaterial} className="border border-linedark px-5 text-[10.5px] uppercase tracking-[0.18em] text-espresso transition-colors hover:border-espresso">
                    Add
                  </button>
                </div>
              </div>

              <div>
                <p className="label-caps text-espresso/50">Colours {errors.colors && <span className="text-[#8a4030]">· {errors.colors}</span>}</p>
                <div className="mt-3 space-y-2.5">
                  {form.colors.map((c, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <input
                        type="color"
                        value={c.hex}
                        onChange={(e) => setColor(i, { hex: e.target.value })}
                        aria-label={`Colour ${i + 1} swatch`}
                        className="h-9 w-10 shrink-0 cursor-pointer border border-linedark bg-parchment p-1"
                      />
                      <input
                        value={c.name}
                        onChange={(e) => setColor(i, { name: e.target.value })}
                        placeholder="Colour name — e.g. Camel suede"
                        aria-label={`Colour ${i + 1} name`}
                        className="flex-1 border border-linedark bg-parchment px-4 py-2.5 text-[13px] font-light text-espresso placeholder:text-espresso/35 focus:border-espresso focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            colors: f.colors.filter((_, idx) => idx !== i),
                          }))
                        }
                        disabled={form.colors.length === 1}
                        aria-label="Remove colour"
                        className="flex h-9 w-9 shrink-0 items-center justify-center text-espresso/45 transition-colors hover:text-espresso disabled:opacity-25"
                      >
                        <IconClose className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, colors: [...f.colors, { id: "", name: "", hex: "#8a7354" }] }))}
                  className="label-caps mt-3 text-bronze underline decoration-linedark underline-offset-4"
                >
                  + Add colour
                </button>
              </div>

              <div>
                <p className="label-caps text-espresso/50">Occasions</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {OCCASIONS.map((o) => (
                    <Chip key={o.id} label={o.label} active={form.occasions.includes(o.id)} onClick={() => toggleIn("occasions", o.id)} />
                  ))}
                </div>
              </div>

              <div>
                <p className="label-caps text-espresso/50">Styles</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {STYLES.map((s) => (
                    <Chip key={s} label={s} active={form.styles.includes(s)} onClick={() => toggleIn("styles", s)} />
                  ))}
                </div>
              </div>

              <AdminField label="Fit note" value={form.fitNote} onChange={(v) => set("fitNote", v)} hint="Optional — shown beside the size selector." placeholder="Runs true to size." />
            </div>
          </SectionCard>

          <SectionCard title="Sizes & inventory" hint="Stock is held per size — the storefront reads this to show availability.">
            <p className="label-caps text-espresso/50">Sizes {errors.sizes && <span className="text-[#8a4030]">· {errors.sizes}</span>}</p>
            <div className="mt-3 grid grid-cols-6 gap-1.5 sm:grid-cols-8 lg:grid-cols-12">
              {SIZES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleIn("sizes", s)}
                  aria-pressed={form.sizes.includes(s)}
                  className={cn(
                    "py-2.5 text-[12px] font-light transition-colors",
                    form.sizes.includes(s)
                      ? "bg-espresso text-ivory"
                      : "border border-linedark text-espresso/70 hover:border-espresso/60"
                  )}
                >
                  {s}
                </button>
              ))}
            </div>

            {form.sizes.length > 0 && (
              <>
                <p className="label-caps mt-7 text-espresso/50">Pairs per size</p>
                {errors.inventory && <p role="alert" className="mt-2 text-[11.5px] text-[#8a4030]">{errors.inventory}</p>}
                <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
                  {form.sizes.map((s) => (
                    <label key={s} className="border border-line bg-parchment p-2 text-center">
                      <span className="block text-[10.5px] uppercase tracking-[0.16em] text-espresso/55">
                        {s}
                      </span>
                      <input
                        type="number"
                        min={0}
                        value={form.inventory[s] ?? "0"}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            inventory: { ...f.inventory, [s]: e.target.value },
                          }))
                        }
                        aria-label={`Stock for size ${s}`}
                        className="mt-1.5 w-full border border-linedark bg-ivory px-1 py-2 text-center text-[13px] font-light text-espresso focus:border-espresso focus:outline-none"
                      />
                    </label>
                  ))}
                </div>
                <p className="mt-3 text-[11.5px] font-light text-espresso/50">
                  {totalPairs} pair{totalPairs === 1 ? "" : "s"} across selected sizes.
                </p>
              </>
            )}
          </SectionCard>
        </div>

        {/* Side column */}
        <div className="space-y-8">
          <SectionCard title="Pricing" hint="Catalogue price is EUR. India retail price is entered separately in INR.">
            <div className="space-y-5">
              <AdminField label="Price (€)" type="number" value={form.price} onChange={(v) => set("price", v)} error={errors.price} placeholder="395" />
              <AdminField label="Compare-at price (€)" type="number" value={form.compareAt} onChange={(v) => set("compareAt", v)} error={errors.compareAt} hint="Optional — shown struck through." placeholder="460" />
              <AdminField label="India retail price (₹, tax-inclusive)" type="number" value={form.indiaRetailPriceInr} onChange={(v) => set("indiaRetailPriceInr", v)} error={errors.indiaRetailPriceInr} hint="Optional until your India MRP is decided. Do not use an FX estimate as a legal selling price." placeholder="e.g. 7999" />
            </div>
          </SectionCard>

          <SectionCard title="Tax & shipping data" hint="Enter only values verified for this exact SKU and its packed parcel.">
            <div className="space-y-5">
              <AdminField label="HSN code" value={form.hsnCode} onChange={(v) => set("hsnCode", v)} error={errors.hsnCode} hint="Leave blank until the correct footwear HSN is confirmed by your tax adviser." placeholder="4–8 digit code" />
              <AdminField label="GST rate (%)" type="number" value={form.gstRatePercent} onChange={(v) => set("gstRatePercent", v)} error={errors.gstRatePercent} hint="Select only the rate confirmed for this SKU; do not infer it from material or product name." placeholder="e.g. 5 or 18" />
              <div className="grid grid-cols-2 gap-3">
                <AdminField label="Packed weight (g)" type="number" value={form.packedWeightGrams} onChange={(v) => set("packedWeightGrams", v)} error={errors.parcel} placeholder="Measured weight" />
                <AdminField label="Packed length (cm)" type="number" value={form.packedLengthCm} onChange={(v) => set("packedLengthCm", v)} placeholder="Length" />
                <AdminField label="Packed width (cm)" type="number" value={form.packedWidthCm} onChange={(v) => set("packedWidthCm", v)} placeholder="Width" />
                <AdminField label="Packed height (cm)" type="number" value={form.packedHeightCm} onChange={(v) => set("packedHeightCm", v)} placeholder="Height" />
              </div>
              {errors.parcel && <p role="alert" className="text-[11.5px] text-[#8a4030]">{errors.parcel}</p>}
              <p className="text-[11.5px] font-light text-espresso/50">Use the complete packed shoe box measurements. Carrier billing may use volumetric weight. These fields do not yet activate shipping or tax calculation.</p>
            </div>
          </SectionCard>

          <SectionCard title="Merchandising">
            <div className="space-y-3">
              <AdminToggle label="New arrival" checked={form.flags.isNew} onChange={(v) => setFlag("isNew", v)} hint="Appears in New Arrivals" />
              <AdminToggle label="Featured / bestseller" checked={form.flags.bestseller} onChange={(v) => setFlag("bestseller", v)} hint="Raised in the atelier dashboard" />
              <AdminToggle label="Signature piece" checked={form.flags.isSignature} onChange={(v) => setFlag("isSignature", v)} hint="Part of a signature category" />
              <AdminToggle label="Limited edition" checked={form.flags.isLimited} onChange={(v) => setFlag("isLimited", v)} hint="Shows the limited marker" />
              <AdminToggle label="Made to order" checked={form.flags.madeToOrder} onChange={(v) => setFlag("madeToOrder", v)} hint="Commissioned after ordering" />
            </div>
          </SectionCard>

          <SectionCard title="Collections" hint="A piece may belong to several collections.">
            <div className="space-y-2">
              {collections.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggleCollection(c.id)}
                  className="flex w-full items-center justify-between border border-line bg-parchment px-4 py-3 text-left transition-colors hover:border-linedark"
                >
                  <span>
                    <span className="block text-[13px] font-light text-espresso">{c.name}</span>
                    <span className="block text-[10.5px] font-light text-espresso/45">{c.season}</span>
                  </span>
                  <span
                    className={cn(
                      "flex h-[17px] w-[17px] items-center justify-center border transition-colors",
                      form.collectionIds.includes(c.id)
                        ? "border-espresso bg-espresso text-ivory"
                        : "border-linedark"
                    )}
                  >
                    {form.collectionIds.includes(c.id) && <IconCheck className="h-2.5 w-2.5" />}
                  </span>
                </button>
              ))}
              {collections.length === 0 && (
                <p className="text-[12px] font-light text-espresso/50">
                  No collections yet — add one under Collections.
                </p>
              )}
            </div>
          </SectionCard>

          <SectionCard title="Identification">
            <div className="space-y-5">
              <AdminField label="SKU" value={form.sku} onChange={(v) => set("sku", v)} hint="Auto-generated if left empty." placeholder="MV-P01" />
              {editing && (
                <p className="text-[11.5px] font-light text-espresso/45">
                  Product ID <span className="text-espresso/70">{editing.id}</span> · slug{" "}
                  <span className="text-espresso/70">{editing.slug}</span>
                </p>
              )}
            </div>
          </SectionCard>

          <SectionCard title="Visibility">
            <div className="space-y-2.5">
              {(
                [
                  { id: "draft", label: "Draft", note: "Hidden from the storefront" },
                  { id: "published", label: "Published", note: "Visible in the catalogue" },
                  { id: "archived", label: "Archived", note: "Retired from the season" },
                ] as { id: PublishStatus; label: string; note: string }[]
              ).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => set("status", o.id)}
                  className={cn(
                    "flex w-full items-center justify-between border px-4 py-3.5 text-left transition-colors",
                    form.status === o.id
                      ? "border-espresso bg-parchment"
                      : "border-line hover:border-linedark"
                  )}
                >
                  <span>
                    <span className="block text-[13px] font-light text-espresso">{o.label}</span>
                    <span className="block text-[10.5px] font-light text-espresso/45">{o.note}</span>
                  </span>
                  <span
                    className={cn(
                      "h-[15px] w-[15px] rounded-full border",
                      form.status === o.id ? "border-espresso bg-espresso" : "border-linedark"
                    )}
                  >
                    {form.status === o.id && <span className="mx-auto mt-[4.5px] block h-[5px] w-[5px] rounded-full bg-ivory" />}
                  </span>
                </button>
              ))}
              {form.status === "out-of-stock" && (
                <p className="border border-bronze/40 bg-sand/30 px-4 py-3 text-[11.5px] font-light text-bronze">
                  Out of stock — publishes with zero pairs. Restock to return to
                  published.
                </p>
              )}
            </div>
          </SectionCard>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-end gap-3 border border-line bg-ivory/95 px-5 py-4 shadow-[0_14px_40px_rgba(62,50,41,0.12)] backdrop-blur-md">
        <p className="mr-auto hidden text-[11.5px] font-light text-espresso/50 sm:block">
          {editing ? `Editing ${editing.sku}` : "New piece"} · {totalPairs} pairs · {form.images.length} image{form.images.length === 1 ? "" : "s"}
        </p>
        <button
          onClick={() => save("draft")}
          className="border border-linedark px-6 py-3.5 text-[10.5px] uppercase tracking-[0.2em] text-espresso transition-colors hover:border-espresso"
        >
          Save as draft
        </button>
        <button
          onClick={() => save("published")}
          className="bg-espresso px-7 py-3.5 text-[10.5px] font-medium uppercase tracking-[0.2em] text-ivory transition-colors hover:bg-bark"
        >
          {editing && editing.status === "published" ? "Save & publish" : "Publish"}
        </button>
      </div>
    </div>
  );
}

function Chip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "border px-3.5 py-2 text-[12px] font-light capitalize transition-colors duration-300",
        active
          ? "border-espresso bg-espresso text-ivory"
          : "border-linedark text-espresso/65 hover:border-espresso/60"
      )}
    >
      {label}
    </button>
  );
}
