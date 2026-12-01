import { useRef, useState } from "react";
import { useShop } from "@/store/ShopContext";
import { SmartImage } from "@/components/ui/SmartImage";
import { IconStar, IconTrash, IconUpload } from "@/components/ui/icons";
import { cn } from "@/utils/cn";
import { isFirebaseConfigured } from "@/lib/firebase";
import { uploadProductImage } from "@/lib/services/mediaApi";

/* ————————————————————————————————————————————————
   MOVA Atelier · multi-image manager
   Multiple photographs per product: upload, preview,
   primary selection, reorder (drag & arrows), remove.
   Firebase Spark uses an external image CDN. Direct uploads
   use short-lived server signatures; hosted URLs remain supported.
   ———————————————————————————————————————————————— */

/** Downscale + re-encode to keep local persistence light. */
export const fileToDataUrl = (
  file: File,
  maxDim = 1400,
  quality = 0.85
): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = () => reject(new Error("Could not read image"));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(file);
  });

export function ImageManager({
  images,
  primary,
  onChange,
}: {
  images: string[];
  primary: number;
  onChange: (images: string[], primary: number) => void;
}) {
  const { pushToast } = useShop();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [processing, setProcessing] = useState(false);
  const [hostedUrl, setHostedUrl] = useState("");
  const cloudMode = isFirebaseConfigured;

  const imagesRef = useRef(images);
  imagesRef.current = images;
  const primaryRef = useRef(primary);
  primaryRef.current = primary;

  const addFiles = async (files: FileList | File[]) => {
    const list = Array.from(files);
    if (list.length === 0) return;
    setProcessing(true);
    let added = 0;
    for (const f of list) {
      if (!["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"].includes(f.type)) {
        pushToast("Use a JPEG, PNG, WebP or GIF image", f.name, "neutral");
        continue;
      }
      if (f.size > 8 * 1024 * 1024) {
        pushToast("Image is too heavy", "Keep files under 8 MB", "neutral");
        continue;
      }
      try {
        const imageUrl = cloudMode ? await uploadProductImage(f) : await fileToDataUrl(f);
        onChange([...imagesRef.current, imageUrl], primaryRef.current);
        added += 1;
      } catch (error) {
        pushToast(
          cloudMode ? "Secure image upload failed" : "Couldn't read that image",
          error instanceof Error ? error.message : f.name,
          "neutral"
        );
      }
    }
    setProcessing(false);
    if (added > 0) pushToast(`${added} image${added > 1 ? "s" : ""} added`, undefined, "success");
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= imagesRef.current.length) return;
    const next = [...imagesRef.current];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    let np = primaryRef.current;
    if (from === np) np = to;
    else if (from < np && to >= np) np -= 1;
    else if (from > np && to <= np) np += 1;
    onChange(next, np);
  };

  const remove = (idx: number) => {
    const next = imagesRef.current.filter((_, i) => i !== idx);
    let np = primaryRef.current;
    if (idx === np) np = 0;
    else if (idx < np) np -= 1;
    onChange(next, Math.min(np, Math.max(next.length - 1, 0)));
  };

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        disabled={processing}
        className="sr-only"
        onChange={(e) => {
          if (e.target.files) addFiles(e.target.files);
          e.target.value = "";
        }}
        aria-label="Upload product images"
      />

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          addFiles(e.dataTransfer.files);
        }}
        className={cn(
          "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4",
          dragging && "outline outline-1 outline-bronze/60"
        )}
      >
        {images.map((src, i) => (
          <div
            key={`${i}-${src.slice(0, 24)}`}
            draggable
            onDragStart={() => setDragIndex(i)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (dragIndex !== null && dragIndex !== i) move(dragIndex, i);
              setDragIndex(null);
            }}
            onDragEnd={() => setDragIndex(null)}
            className={cn(
              "group relative overflow-hidden border transition-colors",
              i === primary ? "border-espresso" : "border-line",
              dragIndex === i && "opacity-40"
            )}
          >
            <div className="aspect-square">
              <SmartImage src={src} alt={`Image ${i + 1}`} className="h-full w-full" />
            </div>

            {i === primary && (
              <span className="absolute left-1.5 top-1.5 bg-espresso px-2 py-0.5 text-[8.5px] font-medium uppercase tracking-[0.18em] text-ivory">
                Main
              </span>
            )}
            <span className="absolute bottom-1.5 left-1.5 bg-ink/50 px-1.5 py-0.5 text-[9px] tracking-[0.14em] text-ivory">
              {String(i + 1).padStart(2, "0")}
            </span>

            {/* hover actions */}
            <div className="absolute inset-x-0 top-0 flex items-center justify-end gap-1 bg-gradient-to-b from-ink/55 to-transparent p-1.5 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
              <button
                type="button"
                onClick={() => onChange(images, i)}
                aria-label={i === primary ? "Main image" : "Set as main image"}
                className={cn(
                  "flex h-7 w-7 items-center justify-center text-ivory transition-colors hover:bg-ivory/20",
                  i === primary && "text-ivory"
                )}
              >
                <IconStar className="h-3.5 w-3.5" filled={i === primary} />
              </button>
              <button
                type="button"
                onClick={() => move(i, i - 1)}
                aria-label="Move image earlier"
                className="flex h-7 w-7 items-center justify-center text-ivory/85 hover:bg-ivory/20"
              >
                <span className="text-[13px] leading-none">←</span>
              </button>
              <button
                type="button"
                onClick={() => move(i, i + 1)}
                aria-label="Move image later"
                className="flex h-7 w-7 items-center justify-center text-ivory/85 hover:bg-ivory/20"
              >
                <span className="text-[13px] leading-none">→</span>
              </button>
              <button
                type="button"
                onClick={() => remove(i)}
                aria-label="Remove image"
                className="flex h-7 w-7 items-center justify-center text-ivory/85 hover:bg-[#7c3526]/60"
              >
                <IconTrash className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}

        {/* Add tile */}
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={processing}
          className={cn(
            "flex aspect-square flex-col items-center justify-center gap-2.5 border border-dashed text-espresso/45 transition-colors disabled:cursor-not-allowed disabled:opacity-40",
            dragging ? "border-bronze bg-sand/30" : "border-linedark hover:border-espresso/60 hover:text-espresso"
          )}
        >
          <IconUpload className="h-5 w-5" />
          <span className="label-caps">{processing ? "Adding…" : cloudMode ? "Upload images" : "Add images"}</span>
        </button>
      </div>

      {cloudMode && (
        <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto]">
          <input
            value={hostedUrl}
            onChange={(event) => setHostedUrl(event.target.value)}
            type="url"
            placeholder="Paste a hosted HTTPS image URL"
            className="min-w-0 border border-linedark bg-transparent px-3 py-2 text-sm text-espresso outline-none focus:border-espresso"
            aria-label="Hosted image URL"
          />
          <button
            type="button"
            onClick={() => {
              const value = hostedUrl.trim();
              try {
                const parsed = new URL(value);
                if (parsed.protocol !== "https:") throw new Error("HTTPS required");
                onChange([...imagesRef.current, value], primaryRef.current);
                setHostedUrl("");
              } catch {
                pushToast("Enter a valid HTTPS image URL", undefined, "neutral");
              }
            }}
            className="label-caps border border-linedark px-4 py-2 text-espresso transition-colors hover:border-espresso"
          >
            Add image URL
          </button>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[11.5px] font-light text-espresso/50">
          Drag to reorder · the <span className="text-espresso/70">Main</span> image leads the customer gallery.
          {cloudMode
            ? " Secure ImageKit uploads require server credentials; hosted HTTPS image URLs are also supported."
            : " Local image previews are stored in this browser only."}
        </p>
        <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="label-caps border border-linedark px-4 py-2 text-espresso transition-colors hover:border-espresso"
          >
            Browse files
          </button>
      </div>
    </div>
  );
}
