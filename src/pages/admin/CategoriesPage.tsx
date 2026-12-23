import { useState } from "react";
import { useCatalogStore, slugify } from "@/store/catalogStore";
import { useShop } from "@/store/ShopContext";
import type { AdminCategory } from "@/lib/types/admin";
import { AdminField, AdminToggle, ConfirmDialog, PageHeader } from "@/components/admin/ui";
import { IconClose, IconEdit, IconPlus, IconTrash } from "@/components/ui/icons";
import { cn } from "@/utils/cn";

/* ————— Category management — flexible, not hard-coded. ————— */

export function CategoriesPage() {
  const categories = useCatalogStore((s) => s.categories);
  const products = useCatalogStore((s) => s.products);
  const { addCategory, updateCategory, removeCategory } = useCatalogStore();
  const { pushToast } = useShop();

  const [adding, setAdding] = useState(false);
  const [newCat, setNewCat] = useState({ label: "", women: true, men: false, blurb: "" });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [edit, setEdit] = useState<AdminCategory | null>(null);
  const [toDelete, setToDelete] = useState<AdminCategory | null>(null);
  const [error, setError] = useState("");

  const countFor = (id: string) => products.filter((p) => p.category === id).length;

  const submitNew = async () => {
    const label = newCat.label.trim();
    if (label.length < 2) {
      setError("Give the category a proper name.");
      return;
    }
    const catId = slugify(label);
    if (categories.some((c) => c.id === catId)) {
      setError("A category with this name already exists.");
      return;
    }
    try {
    await addCategory({
      id: catId,
      label,
      women: newCat.women,
      men: newCat.men,
      blurb: newCat.blurb.trim(),
    });
    setNewCat({ label: "", women: true, men: false, blurb: "" });
    setAdding(false);
    setError("");
    pushToast("Category added", label, "neutral");
    } catch (error) {
      pushToast("Category could not be saved", error instanceof Error ? error.message : "Try again.", "neutral");
    }
  };

  const openEdit = (c: AdminCategory) => {
    setEditingId(c.id);
    setEdit({ ...c });
  };

  const saveEdit = async () => {
    if (!edit || !editingId) return;
    if (!edit.label.trim()) return;
    try {
      await updateCategory(editingId, edit);
      pushToast("Category updated", edit.label, "neutral");
      setEditingId(null);
      setEdit(null);
    } catch (error) {
      pushToast("Category could not be updated", error instanceof Error ? error.message : "Try again.", "neutral");
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    if (countFor(toDelete.id) > 0) {
      pushToast("This category still holds pieces", "Reassign them before removing", "neutral");
      setToDelete(null);
      return;
    }
    try {
      await removeCategory(toDelete.id);
      pushToast("Category removed", toDelete.label, "neutral");
      setToDelete(null);
    } catch (error) {
      pushToast("Category could not be removed", error instanceof Error ? error.message : "Try again.", "neutral");
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        label="Atelier · Catalogue"
        title="Categories"
        actions={
          <button
            onClick={() => setAdding((a) => !a)}
            className="flex items-center gap-3 bg-espresso px-6 py-4 text-[10.5px] font-medium uppercase tracking-[0.22em] text-ivory transition-colors duration-500 hover:bg-bark"
          >
            <IconPlus className="h-3.5 w-3.5" /> Add category
          </button>
        }
      />

      {adding && (
        <div className="border border-line bg-parchment/50 p-6">
          <div className="flex items-center justify-between">
            <h2 className="serif text-xl font-medium text-espresso">New category</h2>
            <button onClick={() => { setAdding(false); setError(""); }} aria-label="Close" className="text-espresso/50 hover:text-espresso">
              <IconClose className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <AdminField label="Category name" value={newCat.label} onChange={(v) => setNewCat({ ...newCat, label: v })} error={error} placeholder="Espadrilles" />
            <AdminField label="Blurb" value={newCat.blurb} onChange={(v) => setNewCat({ ...newCat, blurb: v })} placeholder="Summer, without ceremony." />
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <AdminToggle label="Women" checked={newCat.women} onChange={(v) => setNewCat({ ...newCat, women: v })} />
            <AdminToggle label="Men" checked={newCat.men} onChange={(v) => setNewCat({ ...newCat, men: v })} />
          </div>
          <div className="mt-6 flex gap-3">
            <button onClick={submitNew} className="bg-espresso px-7 py-3.5 text-[10.5px] uppercase tracking-[0.2em] text-ivory transition-colors hover:bg-bark">
              Add category
            </button>
            <button onClick={() => { setAdding(false); setError(""); }} className="border border-linedark px-7 py-3.5 text-[10.5px] uppercase tracking-[0.2em] text-espresso transition-colors hover:border-espresso">
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {categories.map((c) => (
          <div key={c.id} className="border border-line">
            {editingId === c.id && edit ? (
              <div className="p-6">
                <div className="grid gap-5 sm:grid-cols-2">
                  <AdminField label="Label" value={edit.label} onChange={(v) => setEdit({ ...edit, label: v })} />
                  <AdminField label="Blurb" value={edit.blurb} onChange={(v) => setEdit({ ...edit, blurb: v })} />
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <AdminToggle label="Women" checked={edit.women} onChange={(v) => setEdit({ ...edit, women: v })} />
                  <AdminToggle label="Men" checked={edit.men} onChange={(v) => setEdit({ ...edit, men: v })} />
                </div>
                <div className="mt-6 flex gap-3">
                  <button onClick={saveEdit} className="bg-espresso px-7 py-3.5 text-[10.5px] uppercase tracking-[0.2em] text-ivory transition-colors hover:bg-bark">
                    Save changes
                  </button>
                  <button onClick={() => setEditingId(null)} className="border border-linedark px-7 py-3.5 text-[10.5px] uppercase tracking-[0.2em] text-espresso transition-colors hover:border-espresso">
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div className="min-w-0">
                  <p className="serif text-lg font-medium text-espresso">{c.label}</p>
                  <p className="mt-0.5 text-[11.5px] font-light text-espresso/50">
                    /{c.id} · {c.blurb || "No blurb"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-4">
                  <span className="flex gap-2">
                    <span className={cn("border px-2.5 py-1 text-[9.5px] uppercase tracking-[0.16em]", c.women ? "border-linedark text-espresso/70" : "border-line text-espresso/30")}>Women</span>
                    <span className={cn("border px-2.5 py-1 text-[9.5px] uppercase tracking-[0.16em]", c.men ? "border-linedark text-espresso/70" : "border-line text-espresso/30")}>Men</span>
                  </span>
                  <span className="text-[11.5px] font-light text-espresso/50">
                    {countFor(c.id)} piece{countFor(c.id) === 1 ? "" : "s"}
                  </span>
                  <button
                    onClick={() => openEdit(c)}
                    aria-label={`Edit ${c.label}`}
                    className="flex h-8 w-8 items-center justify-center text-espresso/55 transition-colors hover:text-espresso"
                  >
                    <IconEdit className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setToDelete(c)}
                    aria-label={`Delete ${c.label}`}
                    className="flex h-8 w-8 items-center justify-center text-espresso/55 transition-colors hover:text-[#8a4030]"
                  >
                    <IconTrash className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={toDelete !== null}
        title="Remove this category?"
        body={
          <>
            <span className="text-espresso">{toDelete?.label}</span> will be removed
            from the atelier. Categories holding pieces cannot be removed — move
            the pieces first.
          </>
        }
        confirmLabel="Remove category"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
