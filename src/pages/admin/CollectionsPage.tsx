import { useMemo, useRef, useState } from "react";
import { useCatalogStore, slugify } from "@/store/catalogStore";
import { useShop } from "@/store/ShopContext";
import type { Collection } from "@/lib/types";
import {
  AdminField,
  ConfirmDialog,
  PageHeader,
} from "@/components/admin/ui";
import { fileToDataUrl } from "@/components/admin/ImageManager";
import { isFirebaseConfigured } from "@/lib/firebase";
import { uploadProductImage } from "@/lib/services/mediaApi";
import { SmartImage } from "@/components/ui/SmartImage";
import { IconCheck, IconClose, IconEdit, IconPlus, IconTrash, IconUpload } from "@/components/ui/icons";
import { cn } from "@/utils/cn";
import campaignLoafer from "@/assets/campaign-loafer.jpg";
import campaignSneaker from "@/assets/campaign-sneaker.jpg";
import atelierImg from "@/assets/atelier.jpg";
import velvetEvening from "@/assets/velvet-evening.jpg";
import heroHome from "@/assets/hero-home.jpg";
import portoStreet from "@/assets/porto-street.jpg";

/* ————— Collection management — assign pieces, edit stories. ————— */

const PRESET_IMAGES = [
  { label: "Atelier", src: atelierImg },
  { label: "The Loafer", src: campaignLoafer },
  { label: "The Sneaker", src: campaignSneaker },
  { label: "Velvet evening", src: velvetEvening },
  { label: "Quiet Edit", src: heroHome },
  { label: "Porto street", src: portoStreet },
];

export function CollectionsPage() {
  const collections = useCatalogStore((s) => s.collections);
  const products = useCatalogStore((s) => s.products);
  const { addCollection, updateCollection, removeCollection } = useCatalogStore();
  const { pushToast } = useShop();

  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<Collection | null>(null);
  const [busyImg, setBusyImg] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  /* new collection state */
  const [newCol, setNewCol] = useState({ name: "", season: "", tagline: "", description: "", image: PRESET_IMAGES[0].src, productIds: [] as string[] });

  /* edit state */
  const [edit, setEdit] = useState<Collection | null>(null);

  const editing = useMemo(
    () => collections.find((c) => c.id === editingId) ?? null,
    [collections, editingId]
  );

  const submitNew = async () => {
    if (newCol.name.trim().length < 2) {
      pushToast("Give the collection a name", undefined, "neutral");
      return;
    }
    try {
    await addCollection({
      id: `c${Date.now()}`,
      slug: slugify(newCol.name),
      name: newCol.name.trim(),
      season: newCol.season.trim() || "Season",
      tagline: newCol.tagline.trim(),
      description: newCol.description.trim(),
      story: [],
      image: newCol.image,
      productIds: newCol.productIds,
    });
    setNewCol({ name: "", season: "", tagline: "", description: "", image: PRESET_IMAGES[0].src, productIds: [] });
    setAdding(false);
    pushToast("Collection added", newCol.name, "neutral");
    } catch (error) {
      pushToast("Collection could not be saved", error instanceof Error ? error.message : "Try again.", "neutral");
    }
  };

  const openEdit = (c: Collection) => {
    setEditingId(c.id);
    setEdit({ ...c, productIds: [...c.productIds] });
  };

  const saveEdit = async () => {
    if (!edit || !editingId) return;
    try {
    await updateCollection(editingId, {
      name: edit.name,
      season: edit.season,
      tagline: edit.tagline,
      description: edit.description,
      image: edit.image,
      productIds: edit.productIds,
    });
    pushToast("Collection updated", edit.name, "neutral");
    setEditingId(null);
    setEdit(null);
    } catch (error) {
      pushToast("Collection could not be updated", error instanceof Error ? error.message : "Try again.", "neutral");
    }
  };

  const togglePiece = (pid: string) => {
    if (!edit) return;
    setEdit({
      ...edit,
      productIds: edit.productIds.includes(pid)
        ? edit.productIds.filter((x) => x !== pid)
        : [...edit.productIds, pid],
    });
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await removeCollection(toDelete.id);
      pushToast("Collection removed", toDelete.name, "neutral");
      setToDelete(null);
    } catch (error) {
      pushToast("Collection could not be removed", error instanceof Error ? error.message : "Try again.", "neutral");
    }
  };

  const onUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setBusyImg(true);
    try {
      const image = isFirebaseConfigured
        ? await uploadProductImage(files[0], "collections")
        : await fileToDataUrl(files[0]);
      if (edit) setEdit({ ...edit, image });
      else setNewCol((n) => ({ ...n, image }));
    } catch (error) {
      pushToast("Collection image upload failed", error instanceof Error ? error.message : "Try again.", "neutral");
    } finally {
      setBusyImg(false);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        label="Atelier · Catalogue"
        title="Collections"
        actions={
          <button
            onClick={() => setAdding((a) => !a)}
            className="flex items-center gap-3 bg-espresso px-6 py-4 text-[10.5px] font-medium uppercase tracking-[0.22em] text-ivory transition-colors duration-500 hover:bg-bark"
          >
            <IconPlus className="h-3.5 w-3.5" /> Add collection
          </button>
        }
      />

      {adding && (
        <div className="border border-line bg-parchment/50 p-6">
          <div className="flex items-center justify-between">
            <h2 className="serif text-xl font-medium text-espresso">New collection</h2>
            <button onClick={() => setAdding(false)} aria-label="Close" className="text-espresso/50 hover:text-espresso">
              <IconClose className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <AdminField label="Name" value={newCol.name} onChange={(v) => setNewCol({ ...newCol, name: v })} placeholder="The Winter Chapter" />
            <AdminField label="Season / label" value={newCol.season} onChange={(v) => setNewCol({ ...newCol, season: v })} placeholder="Winter 2026" />
          </div>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <AdminField label="Tagline" value={newCol.tagline} onChange={(v) => setNewCol({ ...newCol, tagline: v })} placeholder="For the colder months." />
            <AdminField label="Description" value={newCol.description} onChange={(v) => setNewCol({ ...newCol, description: v })} />
          </div>
          <PresetPicker value={newCol.image} onChange={(src) => setNewCol({ ...newCol, image: src })} onUpload={onUpload} busy={busyImg} fileRef={fileRef} />
          <div className="mt-6 flex gap-3">
            <button onClick={submitNew} className="bg-espresso px-7 py-3.5 text-[10.5px] uppercase tracking-[0.2em] text-ivory transition-colors hover:bg-bark">
              Add collection
            </button>
            <button onClick={() => setAdding(false)} className="border border-linedark px-7 py-3.5 text-[10.5px] uppercase tracking-[0.2em] text-espresso transition-colors hover:border-espresso">
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {collections.map((c) => (
          <div key={c.id} className="border border-line">
            {editingId === c.id && editing ? (
              <div className="p-6">
                <div className="grid gap-5 sm:grid-cols-2">
                  <AdminField label="Name" value={editing.name} onChange={(v) => setEdit({ ...editing, name: v })} />
                  <AdminField label="Season / label" value={editing.season} onChange={(v) => setEdit({ ...editing, season: v })} />
                </div>
                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  <AdminField label="Tagline" value={editing.tagline} onChange={(v) => setEdit({ ...editing, tagline: v })} />
                  <AdminField label="Description" value={editing.description} onChange={(v) => setEdit({ ...editing, description: v })} />
                </div>
                <PresetPicker value={editing.image} onChange={(src) => setEdit({ ...editing, image: src })} onUpload={onUpload} busy={busyImg} fileRef={fileRef} />

                <p className="label-caps mt-7 text-espresso/50">Pieces in this collection · {editing.productIds.length}</p>
                <div className="mt-3 grid max-h-80 grid-cols-1 gap-1.5 overflow-y-auto thin-scroll sm:grid-cols-2">
                  {products
                    .filter((p) => p.status !== "archived")
                    .map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => togglePiece(p.id)}
                        className={cn(
                          "flex items-center gap-3 border px-3 py-2 text-left transition-colors",
                          editing.productIds.includes(p.id)
                            ? "border-espresso bg-parchment"
                            : "border-line hover:border-linedark"
                        )}
                      >
                        <div className="h-9 w-7 shrink-0 overflow-hidden bg-parchment">
                          <SmartImage src={p.images[0]} alt={p.name} className="h-full w-full" />
                        </div>
                        <span className="min-w-0 flex-1 truncate text-[12.5px] font-light text-espresso">{p.name}</span>
                        <span className={cn("flex h-4 w-4 shrink-0 items-center justify-center border", editing.productIds.includes(p.id) ? "border-espresso bg-espresso text-ivory" : "border-linedark")}>
                          {editing.productIds.includes(p.id) && <IconCheck className="h-2.5 w-2.5" />}
                        </span>
                      </button>
                    ))}
                </div>

                <div className="mt-6 flex gap-3">
                  <button onClick={saveEdit} className="bg-espresso px-7 py-3.5 text-[10.5px] uppercase tracking-[0.2em] text-ivory transition-colors hover:bg-bark">
                    Save collection
                  </button>
                  <button onClick={() => setEditingId(null)} className="border border-linedark px-7 py-3.5 text-[10.5px] uppercase tracking-[0.2em] text-espresso transition-colors hover:border-espresso">
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-4 p-4">
                <div className="flex min-w-0 items-center gap-4">
                  <div className="h-16 w-16 shrink-0 overflow-hidden bg-parchment">
                    <SmartImage src={c.image} alt={c.name} className="h-full w-full" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate serif text-lg font-medium text-espresso">{c.name}</p>
                    <p className="text-[11.5px] font-light text-espresso/50">
                      {c.season} · {c.productIds.length} piece{c.productIds.length === 1 ? "" : "s"}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    onClick={() => openEdit(c)}
                    aria-label={`Edit ${c.name}`}
                    className="flex h-8 w-8 items-center justify-center text-espresso/55 transition-colors hover:text-espresso"
                  >
                    <IconEdit className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setToDelete(c)}
                    aria-label={`Delete ${c.name}`}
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
        title="Remove this collection?"
        body={
          <>
            <span className="text-espresso">{toDelete?.name}</span> will be removed
            from the atelier. The pieces themselves stay in the catalogue.
          </>
        }
        confirmLabel="Remove collection"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}

function PresetPicker({
  value,
  onChange,
  onUpload,
  busy,
  fileRef,
}: {
  value: string;
  onChange: (src: string) => void;
  onUpload: (files: FileList | null) => void;
  busy: boolean;
  fileRef: React.RefObject<HTMLInputElement | null>;
}) {
  return (
    <div className="mt-5">
      <p className="label-caps text-espresso/50">Cover image</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {PRESET_IMAGES.map((img) => (
          <button
            key={img.label}
            type="button"
            onClick={() => onChange(img.src)}
            aria-label={`Use ${img.label} image`}
            className={cn(
              "h-14 w-14 overflow-hidden border transition-all",
              value === img.src ? "border-espresso ring-1 ring-espresso ring-offset-2 ring-offset-ivory" : "border-line opacity-70 hover:opacity-100"
            )}
          >
            <SmartImage src={img.src} alt="" className="h-full w-full" />
          </button>
        ))}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => onUpload(e.target.files)}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="flex h-14 w-14 items-center justify-center border border-dashed border-linedark text-espresso/45 transition-colors hover:border-espresso/60 hover:text-espresso"
          aria-label="Upload an image"
        >
          {busy ? <span className="h-4 w-4 animate-spin rounded-full border border-espresso/30 border-t-espresso" /> : <IconUpload className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}
