import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCatalogStore, stockState, stockTotal } from "@/store/catalogStore";
import { useShop } from "@/store/ShopContext";
import type { AdminProduct, PublishStatus } from "@/lib/types/admin";
import { PublishPill, ConfirmDialog, AdminEmpty, PageHeader, AdminSelect } from "@/components/admin/ui";
import { SmartImage } from "@/components/ui/SmartImage";
import {
  IconCopy,
  IconEdit,
  IconEye,
  IconPlus,
  IconSearch,
  IconTrash,
} from "@/components/ui/icons";
import { categoryLabel, formatPrice } from "@/lib/format";
import { cn } from "@/utils/cn";

/* ————— Product management — search, filter, sort, actions. ————— */

const STATUS_TABS: { id: PublishStatus | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "published", label: "Published" },
  { id: "draft", label: "Drafts" },
  { id: "out-of-stock", label: "Out of stock" },
  { id: "archived", label: "Archived" },
];

type SortId = "newest" | "oldest" | "price-asc" | "price-desc" | "name" | "stock";

export function ProductList() {
  const products = useCatalogStore((s) => s.products);
  const categories = useCatalogStore((s) => s.categories);
  const collections = useCatalogStore((s) => s.collections);
  const { setProductStatus, removeProduct, duplicateProduct } = useCatalogStore();
  const { pushToast } = useShop();
  const navigate = useNavigate();

  const [q, setQ] = useState("");
  const [statusTab, setStatusTab] = useState<PublishStatus | "all">("all");
  const [cat, setCat] = useState("all");
  const [gender, setGender] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [collection, setCollection] = useState("all");
  const [sort, setSort] = useState<SortId>("newest");
  const [toDelete, setToDelete] = useState<AdminProduct | null>(null);

  const filtered = useMemo(() => {
    const lower = q.trim().toLowerCase();
    let list = products.filter((p) => {
      if (statusTab !== "all" && p.status !== statusTab) return false;
      if (cat !== "all" && p.category !== cat) return false;
      if (gender !== "all" && p.gender !== gender) return false;
      if (collection !== "all") {
        const c = collections.find((x) => x.id === collection);
        if (!c || !c.productIds.includes(p.id)) return false;
      }
      if (stockFilter === "out" && stockState(p) !== "out") return false;
      if (stockFilter === "low" && stockState(p) !== "low") return false;
      if (stockFilter === "in" && stockState(p) !== "in") return false;
      if (lower) {
        const hay = [p.name, p.sku, p.subtitle, categoryLabel(p.category)]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(lower)) return false;
      }
      return true;
    });
    switch (sort) {
      case "oldest":
        list = [...list].sort((a, b) => a.lastUpdated.localeCompare(b.lastUpdated));
        break;
      case "price-asc":
        list = [...list].sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        list = [...list].sort((a, b) => b.price - a.price);
        break;
      case "name":
        list = [...list].sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "stock":
        list = [...list].sort((a, b) => stockTotal(a) - stockTotal(b));
        break;
      default:
        list = [...list].sort((a, b) => b.lastUpdated.localeCompare(a.lastUpdated));
    }
    return list;
  }, [products, q, statusTab, cat, gender, stockFilter, collection, sort, collections]);

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await removeProduct(toDelete.id);
      pushToast("Piece removed from the catalogue", toDelete.name, "neutral");
      setToDelete(null);
    } catch (error) {
      pushToast("Piece could not be removed", error instanceof Error ? error.message : "Try again.", "neutral");
    }
  };

  const onDuplicate = async (p: AdminProduct) => {
    try {
      const id = await duplicateProduct(p.id);
      if (id) pushToast("Copy created as a draft", p.name, "neutral");
    } catch (error) {
      pushToast("Copy could not be created", error instanceof Error ? error.message : "Try again.", "neutral");
    }
  };

  const onTogglePublish = async (p: AdminProduct) => {
    const next: PublishStatus = p.status === "published" ? "draft" : "published";
    try {
      await setProductStatus(p.id, next);
      pushToast(
        next === "published" ? "Published to the catalogue" : "Withdrawn from the catalogue",
        p.name,
        "neutral"
      );
    } catch (error) {
      pushToast("Product status was not changed", error instanceof Error ? error.message : "Try again.", "neutral");
    }
  };

  const counts = useMemo(
    () => ({
      all: products.length,
      published: products.filter((p) => p.status === "published").length,
      draft: products.filter((p) => p.status === "draft").length,
      "out-of-stock": products.filter((p) => p.status === "out-of-stock").length,
      archived: products.filter((p) => p.status === "archived").length,
    }),
    [products]
  );

  return (
    <div className="space-y-8">
      <PageHeader
        label="Atelier · Catalogue"
        title="Products"
        actions={
          <Link
            to="/admin/products/new"
            className="flex items-center gap-3 bg-espresso px-7 py-4 text-[10.5px] font-medium uppercase tracking-[0.22em] text-ivory transition-colors duration-500 hover:bg-bark"
          >
            <IconPlus className="h-3.5 w-3.5" /> Add product
          </Link>
        }
      />

      {/* Status tabs */}
      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setStatusTab(t.id)}
            className={cn(
              "border px-4 py-2 text-[10.5px] uppercase tracking-[0.16em] transition-colors duration-300",
              statusTab === t.id
                ? "border-espresso bg-espresso text-ivory"
                : "border-linedark text-espresso/60 hover:border-espresso/60"
            )}
          >
            {t.label} <span className="ml-1 opacity-60">{counts[t.id]}</span>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="grid gap-3 md:grid-cols-[1.6fr_1fr_1fr_1fr_1fr_auto]">
        <div className="relative">
          <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-espresso/40" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search pieces, SKUs…"
            aria-label="Search products"
            className="w-full border border-linedark bg-parchment py-3 pl-10 pr-4 text-[13px] font-light text-espresso placeholder:text-espresso/35 focus:border-espresso focus:outline-none"
          />
        </div>
        <AdminSelect
          label="Category"
          value={cat}
          onChange={setCat}
          options={[
            { value: "all", label: "All categories" },
            ...categories.map((c) => ({ value: c.id, label: c.label })),
          ]}
        />
        <AdminSelect
          label="Gender"
          value={gender}
          onChange={setGender}
          options={[
            { value: "all", label: "All" },
            { value: "women", label: "Women" },
            { value: "men", label: "Men" },
            { value: "unisex", label: "Unisex" },
          ]}
        />
        <AdminSelect
          label="Stock"
          value={stockFilter}
          onChange={setStockFilter}
          options={[
            { value: "all", label: "Any stock" },
            { value: "in", label: "In stock" },
            { value: "low", label: "Low stock" },
            { value: "out", label: "No stock" },
          ]}
        />
        <AdminSelect
          label="Collection"
          value={collection}
          onChange={setCollection}
          options={[
            { value: "all", label: "Any collection" },
            ...collections.map((c) => ({ value: c.id, label: c.name })),
          ]}
        />
        <AdminSelect
          label="Sort"
          value={sort}
          onChange={(v) => setSort(v as SortId)}
          options={[
            { value: "newest", label: "Newest" },
            { value: "oldest", label: "Oldest" },
            { value: "name", label: "Name A–Z" },
            { value: "price-asc", label: "Price ↑" },
            { value: "price-desc", label: "Price ↓" },
            { value: "stock", label: "Stock ↑" },
          ]}
        />
      </div>

      <p className="text-[12px] font-light text-espresso/50">
        {filtered.length} piece{filtered.length === 1 ? "" : "s"}
      </p>

      {filtered.length === 0 ? (
        <AdminEmpty
          title="Nothing in this drawer"
          body="No pieces match these filters. Loosen the search or choose another status."
          action={{ label: "Clear filters", onClick: () => { setQ(""); setCat("all"); setGender("all"); setStockFilter("all"); setCollection("all"); setStatusTab("all"); } }}
        />
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-x-auto border border-line md:block">
            <table className="w-full min-w-[880px] text-left">
              <thead>
                <tr className="border-b border-line bg-parchment/60 text-[10px] uppercase tracking-[0.18em] text-espresso/45">
                  <th className="px-5 py-3.5 font-medium">Piece</th>
                  <th className="px-4 py-3.5 font-medium">Category</th>
                  <th className="px-4 py-3.5 font-medium">Price</th>
                  <th className="px-4 py-3.5 font-medium">Stock</th>
                  <th className="px-4 py-3.5 font-medium">Status</th>
                  <th className="px-4 py-3.5 font-medium">Updated</th>
                  <th className="px-4 py-3.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((p) => (
                  <tr key={p.id} className="transition-colors hover:bg-parchment/40">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3.5">
                        <div className="h-14 w-11 shrink-0 overflow-hidden bg-parchment">
                          <SmartImage src={p.images[0]} alt={p.name} className="h-full w-full" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-[13.5px] font-normal text-espresso">{p.name}</p>
                          <p className="text-[10.5px] font-light text-espresso/45">
                            {p.sku}
                            {p.bestseller && " · Featured"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-[12.5px] font-light text-espresso/70">
                      {categoryLabel(p.category)}
                      <span className="block text-[10.5px] text-espresso/40 capitalize">{p.gender}</span>
                    </td>
                    <td className="px-4 py-3.5 text-[13px] text-espresso">{formatPrice(p.price)}</td>
                    <td className="px-4 py-3.5">
                      <StockBadge p={p} />
                    </td>
                    <td className="px-4 py-3.5"><PublishPill status={p.status} /></td>
                    <td className="px-4 py-3.5 text-[11.5px] font-light text-espresso/50">
                      {new Date(p.lastUpdated).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                    </td>
                    <td className="px-4 py-3.5">
                      <RowActions p={p} onDelete={setToDelete} onDuplicate={onDuplicate} onTogglePublish={onTogglePublish} navigate={navigate} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {filtered.map((p) => (
              <div key={p.id} className="border border-line p-4">
                <div className="flex gap-4">
                  <div className="h-20 w-16 shrink-0 overflow-hidden bg-parchment">
                    <SmartImage src={p.images[0]} alt={p.name} className="h-full w-full" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-normal text-espresso">{p.name}</p>
                    <p className="text-[10.5px] font-light text-espresso/45">
                      {p.sku} · {categoryLabel(p.category)}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <PublishPill status={p.status} />
                      <StockBadge p={p} />
                    </div>
                  </div>
                  <p className="shrink-0 text-[13px] text-espresso">{formatPrice(p.price)}</p>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
                  <MobileAction label="Edit" onClick={() => navigate(`/admin/products/${p.id}/edit`)} />
                  <MobileAction label="Preview" onClick={() => navigate(`/admin/products/${p.id}/preview`)} />
                  {p.status === "published" && (
                    <MobileAction label="View" onClick={() => navigate(`/product/${p.slug}`)} />
                  )}
                  <MobileAction label="Copy" onClick={() => onDuplicate(p)} />
                  <MobileAction
                    label={p.status === "published" ? "Unpublish" : "Publish"}
                    onClick={() => onTogglePublish(p)}
                  />
                  <MobileAction label="Delete" danger onClick={() => setToDelete(p)} />
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title="Remove this piece?"
        body={
          <>
            <span className="text-espresso">{toDelete?.name}</span> ({toDelete?.sku}) will
            be removed from the catalogue and the customer storefront. This
            action can't be undone in the demo environment.
          </>
        }
        confirmLabel="Remove piece"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}

function StockBadge({ p }: { p: AdminProduct }) {
  const s = stockState(p);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-[11px] font-light",
        s === "out" && "text-[#8a4030]",
        s === "low" && "text-bronze",
        s === "in" && "text-espresso/60"
      )}
    >
      <span
        className={cn(
          "h-[5px] w-[5px] rounded-full",
          s === "out" && "bg-[#9a4b3a]",
          s === "low" && "bg-bronze",
          s === "in" && "bg-[#7d8f6f]"
        )}
      />
      {s === "out" ? "None" : `${stockTotal(p)} pairs`}
    </span>
  );
}

function RowActions({
  p,
  onDelete,
  onDuplicate,
  onTogglePublish,
  navigate,
}: {
  p: AdminProduct;
  onDelete: (p: AdminProduct) => void;
  onDuplicate: (p: AdminProduct) => void;
  onTogglePublish: (p: AdminProduct) => void;
  navigate: ReturnType<typeof useNavigate>;
}) {
  return (
    <div className="flex items-center justify-end gap-1.5">
      <ActionIcon label="Edit" onClick={() => navigate(`/admin/products/${p.id}/edit`)}>
        <IconEdit className="h-3.5 w-3.5" />
      </ActionIcon>
      <ActionIcon label="Preview" onClick={() => navigate(`/admin/products/${p.id}/preview`)}>
        <IconEye className="h-3.5 w-3.5" />
      </ActionIcon>
      {p.status === "published" && (
        <ActionIcon label="View on storefront" onClick={() => navigate(`/product/${p.slug}`)}>
          <IconSearch className="h-3.5 w-3.5" />
        </ActionIcon>
      )}
      <ActionIcon label="Duplicate" onClick={() => onDuplicate(p)}>
        <IconCopy className="h-3.5 w-3.5" />
      </ActionIcon>
      <button
        onClick={() => onTogglePublish(p)}
        className="border border-line px-3 py-2 text-[9.5px] uppercase tracking-[0.16em] text-espresso/65 transition-colors hover:border-espresso hover:text-espresso"
      >
        {p.status === "published" ? "Unpublish" : "Publish"}
      </button>
      <ActionIcon label="Delete" danger onClick={() => onDelete(p)}>
        <IconTrash className="h-3.5 w-3.5" />
      </ActionIcon>
    </div>
  );
}

function ActionIcon({
  children,
  label,
  onClick,
  danger,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        "flex h-8 w-8 items-center justify-center border border-transparent text-espresso/55 transition-colors hover:border-linedark hover:text-espresso",
        danger && "hover:border-[#9a4b3a]/40 hover:text-[#8a4030]"
      )}
    >
      {children}
    </button>
  );
}

function MobileAction({
  label,
  onClick,
  danger,
}: {
  label: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "border border-line px-3 py-2 text-[9.5px] uppercase tracking-[0.14em] transition-colors",
        danger ? "text-[#8a4030] hover:border-[#9a4b3a]/50" : "text-espresso/65 hover:border-espresso/60"
      )}
    >
      {label}
    </button>
  );
}
