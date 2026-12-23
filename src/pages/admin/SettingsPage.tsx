import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCatalogStore } from "@/store/catalogStore";
import { useAdmin } from "@/store/AdminContext";
import { useShop } from "@/store/ShopContext";
import { AdminField, ConfirmDialog, PageHeader, SectionCard } from "@/components/admin/ui";
import { IconSignOut } from "@/components/ui/icons";
import { fetchCommerceHealth, type CommerceHealth } from "@/lib/services/commerceApi";

/* ————— Atelier settings — house values & future integrations. ————— */

const INTEGRATIONS = [
  { name: "Firebase Authentication", note: "Customer and custom-claim staff sign-in", status: "Connected" },
  { name: "Cloud Firestore", note: "Live catalogue, customer data and security rules", status: "Connected" },
  { name: "ImageKit", note: "Optional hosted product photography; server credentials required for uploads", status: "Optional · Not configured" },
];

export function SettingsPage() {
  const settings = useCatalogStore((s) => s.settings);
  const updateSettings = useCatalogStore((s) => s.updateSettings);
  const resetDemoData = useCatalogStore((s) => s.resetDemoData);
  const { admin, signOut } = useAdmin();
  const { pushToast } = useShop();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    freeShippingOver: String(settings.freeShippingOver),
    autoLowStockAt: String(settings.autoLowStockAt),
    atelierEmail: settings.atelierEmail,
  });
  const [confirmReset, setConfirmReset] = useState(false);
  const [commerceHealth, setCommerceHealth] = useState<CommerceHealth | null>(null);
  const [commerceHealthError, setCommerceHealthError] = useState("");
  const [commerceHealthLoading, setCommerceHealthLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchCommerceHealth()
      .then((health) => { if (active) setCommerceHealth(health); })
      .catch((error) => {
        if (active) setCommerceHealthError(error instanceof Error ? error.message : "Commerce API unavailable.");
      })
      .finally(() => { if (active) setCommerceHealthLoading(false); });
    return () => { active = false; };
  }, []);

  const save = async () => {
    const over = Number(form.freeShippingOver);
    const low = Number(form.autoLowStockAt);
    if (!Number.isFinite(over) || over < 0 || !Number.isInteger(low) || low < 1) {
      pushToast("Check the house settings", "Delivery threshold must be zero or more; low-stock threshold must be a positive whole number.", "neutral");
      return;
    }
    try {
      await updateSettings({
        freeShippingOver: over,
        autoLowStockAt: low,
        atelierEmail: form.atelierEmail.trim() || settings.atelierEmail,
      });
      pushToast("House settings saved", undefined, "neutral");
    } catch (error) {
      pushToast("House settings could not be saved", error instanceof Error ? error.message : "Try again.", "neutral");
    }
  };

  const doReset = () => {
    resetDemoData();
    setConfirmReset(false);
    pushToast("Demo data restored", "The catalogue is back to its seed state", "neutral");
  };

  return (
    <div className="space-y-8">
      <PageHeader label="Atelier · House" title="Settings" />

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-8">
          <SectionCard title="House values" hint="Defaults used across the storefront.">
            <div className="space-y-5">
              <AdminField
                label="Complimentary delivery over (€)"
                type="number"
                value={form.freeShippingOver}
                onChange={(v) => setForm({ ...form, freeShippingOver: v })}
                hint="The storefront shows free delivery above this amount."
              />
              <AdminField
                label="Low-stock threshold (pairs)"
                type="number"
                value={form.autoLowStockAt}
                onChange={(v) => setForm({ ...form, autoLowStockAt: v })}
                hint="Totals at or below this count read as low stock."
              />
              <AdminField
                label="Atelier email"
                value={form.atelierEmail}
                onChange={(v) => setForm({ ...form, atelierEmail: v })}
              />
              <button
                onClick={save}
                className="bg-espresso px-8 py-4 text-[10.5px] font-medium uppercase tracking-[0.22em] text-ivory transition-colors hover:bg-bark"
              >
                Save settings
              </button>
            </div>
          </SectionCard>

          <SectionCard title="Session" hint="The atelier administrator.">
            <p className="text-[13.5px] font-light text-espresso/75">
              Signed in as <span className="text-espresso">{admin?.email}</span>
            </p>
            <button
              onClick={() => {
                signOut();
                navigate("/admin/login", { replace: true });
              }}
              className="mt-5 flex items-center gap-3 border border-linedark px-6 py-3.5 text-[10.5px] uppercase tracking-[0.2em] text-espresso transition-colors hover:border-espresso"
            >
              <IconSignOut className="h-3.5 w-3.5" /> Sign out of the atelier
            </button>
          </SectionCard>
        </div>

        <div className="space-y-8">
          <SectionCard title="Connected services" hint="Service and order readiness reported by the live commerce API.">
            <ul className="space-y-3">
              {[
                ...INTEGRATIONS,
                {
                  name: "Commerce API",
                  note: "Trusted order, shipping and stock verification service",
                  status: commerceHealthLoading ? "Checking" : commerceHealth?.ok ? "Connected" : commerceHealthError ? "Unavailable" : "Not configured",
                },
                {
                  name: "Checkout configuration",
                  note: commerceHealth?.commerceConfigurationError || "Currency, delivery countries, rates and tax configuration",
                  status: commerceHealthLoading ? "Checking" : commerceHealth?.commerceConfigured ? "Ready" : "Incomplete",
                },
                {
                  name: "Cash on delivery",
                  note: "Payment remains pending until cash collection is confirmed after delivery",
                  status: commerceHealthLoading ? "Checking" : commerceHealth?.cashOnDeliveryConfigured ? "Enabled" : "Disabled",
                },
                {
                  name: "Online payments",
                  note: "Hosted payment provider and verified webhook",
                  status: "Not enabled",
                },
              ].map((i) => (
                <li key={i.name} className="flex items-center justify-between gap-4 border border-line bg-parchment/50 px-4 py-3.5">
                  <div>
                    <p className="text-[13px] font-light text-espresso">{i.name}</p>
                    <p className="text-[11px] font-light text-espresso/45">{i.note}</p>
                  </div>
                  <span className="shrink-0 border border-linedark px-2.5 py-1 text-[9px] uppercase tracking-[0.16em] text-espresso/55">
                    {i.status}
                  </span>
                </li>
              ))}
            </ul>
            {commerceHealthError && <p role="alert" className="mt-4 text-[11.5px] leading-relaxed text-[#8a4030]">{commerceHealthError}</p>}
            {!commerceHealth?.commerceConfigured && !commerceHealthLoading && (
              <p className="mt-4 border border-line bg-parchment/60 p-4 text-[11.5px] leading-relaxed text-espresso/65">
                Checkout stays safely disabled until the server-only commerce settings are completed. These values must be configured as private environment variables on the API host; they are deliberately not editable in the browser.
              </p>
            )}
          </SectionCard>

          <SectionCard title="Danger zone">
            <p className="text-[12.5px] font-light leading-relaxed text-espresso/60">
              Restore the demo catalogue to its seed state — removes atelier
              edits, drafts and status changes created during this session.
            </p>
            <button
              onClick={() => setConfirmReset(true)}
              className="mt-4 border border-[#9a4b3a]/40 px-6 py-3.5 text-[10.5px] uppercase tracking-[0.2em] text-[#8a4030] transition-colors hover:border-[#9a4b3a]"
            >
              Reset demo data
            </button>
          </SectionCard>
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Restore the demo catalogue?"
        body="All atelier edits — new pieces, price changes, status updates, removed products — will return to the original seed state."
        confirmLabel="Restore demo data"
        danger
        onConfirm={doReset}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
}
