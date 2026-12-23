import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useShop } from "@/store/ShopContext";
import { apiCuratorRespond } from "@/lib/services/api";
import { useCatalogStore } from "@/store/catalogStore";
import { formatPrice } from "@/lib/format";
import { SmartImage } from "@/components/ui/SmartImage";
import { IconArrowUpRight, IconClose, IconSpark } from "@/components/ui/icons";

interface Message {
  role: "user" | "curator";
  text: string;
  productIds?: string[];
  followUps?: string[];
}

const OPENING: Message = {
  role: "curator",
  text: "Good evening. I keep the house in order and know its pieces well. Tell me what you need — an occasion, a preference, a question — and I'll edit the collection down for you.",
  followUps: [
    "A formal dinner, elegant but not traditional",
    "Something for everyday that never wears out",
    "A gift for someone who has everything",
  ],
};

export function CuratorPanel() {
  const { overlays, setOverlay, profile } = useShop();
  const [messages, setMessages] = useState<Message[]>([OPENING]);
  const [draft, setDraft] = useState("");
  const [thinking, setThinking] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const storeProducts = useCatalogStore((s) => s.products);
  const publishedProducts = storeProducts.filter((product) => product.status === "published");

  useEffect(() => {
    const handler = (e: Event) => {
      setOverlay("curatorOpen", true);
      const seed = (e as CustomEvent).detail as string | undefined;
      if (seed) send(seed);
    };
    document.addEventListener("mova:open-curator", handler);
    return () => document.removeEventListener("mova:open-curator", handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, thinking]);

  const send = async (text?: string) => {
    const value = (text ?? draft).trim();
    if (!value || thinking) return;
    setDraft("");
    setMessages((m) => [...m, { role: "user", text: value }]);
    setThinking(true);
    let intent: Awaited<ReturnType<typeof apiCuratorRespond>>;
    try {
      intent = await apiCuratorRespond(value);
    } catch (error) {
      console.error("[MOVA] Curator response failed:", error);
      intent = {
        matched: false,
        reply: "I’m having trouble reaching the collection just now. Please try again in a moment.",
        productIds: [],
        followUps: ["Show me everyday pieces", "Find something for an evening", "Browse the collection"],
      };
    }
    setThinking(false);
    setMessages((m) => [
      ...m,
      {
        role: "curator",
        text: intent.reply,
        productIds: intent.productIds.length ? intent.productIds : undefined,
        followUps: intent.followUps,
      },
    ]);
  };

  return (
    <AnimatePresence>
      {overlays.curatorOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="fixed inset-0 z-50 bg-ink/35 backdrop-blur-[2px]"
            onClick={() => setOverlay("curatorOpen", false)}
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.55, ease: [0.22, 0.61, 0.36, 1] }}
            className="fixed bottom-0 right-0 top-0 z-50 flex w-full max-w-[560px] flex-col bg-ivory shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-label="The Curator — private assistance"
          >
            {/* Header */}
            <div className="border-b border-line bg-parchment px-6 py-5 md:px-8">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-linedark text-bronze">
                    <IconSpark className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="serif text-xl font-medium leading-none text-espresso">
                      The Curator
                    </p>
                    <p className="mt-1.5 text-[10.5px] uppercase tracking-[0.2em] text-espresso/50">
                      Private assistance · {profile.firstName}'s client profile
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setOverlay("curatorOpen", false)}
                  aria-label="Close The Curator"
                  className="flex h-9 w-9 items-center justify-center text-espresso/70 hover:text-espresso"
                >
                  <IconClose className="h-4.5 w-4.5" />
                </button>
              </div>
            </div>

            {/* Thread */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-7 md:px-8">
              <div className="space-y-7">
                {messages.map((m, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, ease: [0.22, 0.61, 0.36, 1] }}
                    className={m.role === "user" ? "flex justify-end" : "flex justify-start"}
                  >
                    <div className={m.role === "user" ? "max-w-[85%]" : "w-full"}>
                      {m.role === "user" ? (
                        <p className="bg-espresso px-5 py-3.5 text-[14px] font-light leading-relaxed text-ivory">
                          {m.text}
                        </p>
                      ) : (
                        <div className="border border-line bg-parchment px-5 py-5 md:px-6">
                          <p className="text-[14px] font-light leading-[1.85] text-espresso/85">
                            {m.text}
                          </p>

                          {m.productIds && (
                            <div className="mt-5 space-y-3">
                              {m.productIds.map((id) => {
                                const p = publishedProducts.find((product) => product.id === id);
                                if (!p) return null;
                                return (
                                  <Link
                                    key={id}
                                    to={`/product/${p.slug}`}
                                    onClick={() => setOverlay("curatorOpen", false)}
                                    className="group flex items-center gap-4 border border-line bg-ivory p-3 transition-colors duration-300 hover:border-espresso"
                                  >
                                    <div className="h-16 w-13 w-[52px] shrink-0 overflow-hidden">
                                      <SmartImage src={p.images[0]} alt={p.name} className="h-full w-full" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <p className="serif truncate text-[15.5px] font-medium text-espresso">
                                        {p.name}
                                      </p>
                                      <p className="mt-0.5 truncate text-[11.5px] font-light text-espresso/55">
                                        {p.colors[0].name} · {formatPrice(p.price)}
                                      </p>
                                    </div>
                                    <IconArrowUpRight className="h-4 w-4 shrink-0 text-espresso/35 transition-all duration-300 group-hover:text-bronze" />
                                  </Link>
                                );
                              })}
                            </div>
                          )}

                          {m.followUps && (
                            <div className="mt-4 flex flex-wrap gap-2">
                              {m.followUps.map((f) => (
                                <button
                                  key={f}
                                  onClick={() => send(f)}
                                  className="border border-linedark px-3.5 py-2 text-[11.5px] font-light text-espresso/70 transition-colors duration-300 hover:border-espresso hover:text-espresso"
                                >
                                  {f}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}

                {thinking && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex items-center gap-2 pl-1"
                  >
                    {[0, 1, 2].map((d) => (
                      <motion.span
                        key={d}
                        className="h-1.5 w-1.5 rounded-full bg-espresso/40"
                        animate={{ opacity: [0.25, 1, 0.25] }}
                        transition={{ duration: 1.1, repeat: Infinity, delay: d * 0.18 }}
                      />
                    ))}
                  </motion.div>
                )}
              </div>
            </div>

            {/* Composer */}
            <div className="border-t border-line bg-ivory px-5 pb-5 pt-4 md:px-8">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  send();
                }}
                className="flex items-center gap-3"
              >
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Describe the occasion…"
                  aria-label="Message to The Curator"
                  className="flex-1 border border-linedark bg-parchment px-4 py-3.5 text-[14px] font-light text-espresso placeholder:text-espresso/35 focus:border-espresso focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!draft.trim() || thinking}
                  aria-label="Send message"
                  className="flex h-[47px] w-[47px] shrink-0 items-center justify-center bg-espresso text-ivory transition-colors duration-300 hover:bg-bark disabled:opacity-40"
                >
                  <IconArrowUpRight className="h-4.5 w-4.5" />
                </button>
              </form>
              <p className="mt-3 text-[10.5px] font-light leading-relaxed text-espresso/45">
                The Curator develops with your client profile — selections become
                more personal as your preferences, sizes and history are learned.
              </p>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
