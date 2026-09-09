import { AnimatePresence, motion } from "framer-motion";
import { useShop } from "@/store/ShopContext";
import { IconCheck, IconClose } from "@/components/ui/icons";
import { cn } from "@/utils/cn";

export function Toasts() {
  const { toasts, dismissToast, setOverlay } = useShop();

  return (
    <div
      className="pointer-events-none fixed bottom-6 left-5 z-[60] flex w-[calc(100%-40px)] max-w-sm flex-col gap-3 md:left-8"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 16, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.99 }}
            transition={{ duration: 0.45, ease: [0.22, 0.61, 0.36, 1] }}
            className="pointer-events-auto flex items-start gap-3.5 border border-line bg-ivory px-5 py-4 shadow-[0_18px_50px_rgba(62,50,41,0.14)]"
          >
            <span
              className={cn(
                "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
                t.kind === "success" ? "bg-espresso text-ivory" : "bg-sand text-espresso"
              )}
            >
              <IconCheck className="h-3 w-3" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-normal text-espresso">{t.message}</p>
              {t.hint && (
                <p className="mt-0.5 truncate text-[12px] font-light text-espresso/55">
                  {t.hint}
                </p>
              )}
              {t.message.startsWith("Added to your bag") && (
                <button
                  onClick={() => {
                    dismissToast(t.id);
                    setOverlay("bagOpen", true);
                  }}
                  className="mt-2 text-[10.5px] font-medium uppercase tracking-[0.2em] text-bronze underline decoration-linedark underline-offset-4 hover:text-espresso"
                >
                  View bag
                </button>
              )}
            </div>
            <button
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="text-espresso/40 transition-colors hover:text-espresso"
            >
              <IconClose className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
