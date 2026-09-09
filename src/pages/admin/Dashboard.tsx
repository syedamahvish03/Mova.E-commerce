import { Link } from "react-router-dom";
import { useCatalogStore, stockState, stockTotal } from "@/store/catalogStore";
import { PublishPill, OrderStatusPill } from "@/components/admin/ui";
import { SmartImage } from "@/components/ui/SmartImage";
import {
  IconGrid,
  IconLayers,
  IconPackage,
  IconPlus,
} from "@/components/ui/icons";
import { categoryLabel, formatPrice } from "@/lib/format";

/* ————— Atelier dashboard — quiet, editorial, useful. ————— */

export function Dashboard() {
  const products = useCatalogStore((s) => s.products);
  const orders = useCatalogStore((s) => s.orders);
  const collections = useCatalogStore((s) => s.collections);

  const published = products.filter((p) => p.status === "published");
  const drafts = products.filter((p) => p.status === "draft");
  const lowStock = products.filter(
    (p) => p.status !== "archived" && stockState(p) !== "in"
  );
  const featured = products.filter((p) => p.bestseller || p.isSignature);
  const newArrivals = products.filter((p) => p.isNew);
  const activity = [...products]
    .sort((a, b) => b.lastUpdated.localeCompare(a.lastUpdated))
    .slice(0, 5);

  const stats = [
    { label: "Pieces in catalogue", value: products.length, note: "all states" },
    { label: "Published", value: published.length, note: "visible to clients" },
    { label: "Drafts", value: drafts.length, note: "in progress" },
    { label: "Low / no stock", value: lowStock.length, note: "needs attention" },
    { label: "Atelier orders", value: orders.length, note: "this season" },
  ];

  return (
    <div className="space-y-12">
      <div className="flex flex-wrap items-end justify-between gap-5 border-b border-line pb-7">
        <div>
          <p className="label-luxe text-espresso/45">Atelier overview</p>
          <h1 className="serif mt-3 text-4xl font-medium text-espresso md:text-[42px]">
            The house, in numbers.
          </h1>
          <p className="mt-2.5 text-[13px] font-light text-espresso/55">
            {new Date().toLocaleDateString("en-GB", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>
        <Link
          to="/admin/products/new"
          className="flex items-center gap-3 bg-espresso px-7 py-4 text-[10.5px] font-medium uppercase tracking-[0.22em] text-ivory transition-colors duration-500 hover:bg-bark"
        >
          <IconPlus className="h-3.5 w-3.5" /> Add product
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {stats.map((s) => (
          <div key={s.label} className="border border-line bg-parchment/50 p-5">
            <p className="label-caps text-espresso/45">{s.label}</p>
            <p className="serif mt-3 text-4xl font-medium text-espresso">{s.value}</p>
            <p className="mt-1.5 text-[11px] font-light text-espresso/50">{s.note}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        {/* Recent orders */}
        <section>
          <div className="flex items-baseline justify-between border-b border-line pb-4">
            <h2 className="serif text-2xl font-medium text-espresso">Recent orders</h2>
            <Link to="/admin/orders" className="label-caps text-bronze underline decoration-linedark underline-offset-4">
              Manage orders
            </Link>
          </div>
          <ul className="divide-y divide-line">
            {orders.slice(0, 5).map((o) => (
              <li key={o.id}>
                <Link
                  to={`/admin/orders/${o.id}`}
                  className="group flex items-center justify-between gap-4 py-4 transition-colors hover:bg-parchment/60"
                >
                  <div className="min-w-0">
                    <p className="label-caps text-espresso/45">{o.number}</p>
                    <p className="mt-1 truncate text-[13.5px] font-light text-espresso/80">
                      {o.customer.name} · {o.items.length} piece{o.items.length > 1 ? "s" : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-4">
                    <span className="text-[13px] text-espresso">{formatPrice(o.total)}</span>
                    <OrderStatusPill status={o.status} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Quick actions + attention */}
        <div className="space-y-8">
          <section>
            <h2 className="serif border-b border-line pb-4 text-2xl font-medium text-espresso">
              Quick actions
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {[
                { to: "/admin/products/new", label: "Add product", icon: IconPlus },
                { to: "/admin/products", label: "Manage products", icon: IconGrid },
                { to: "/admin/orders", label: "Manage orders", icon: IconPackage },
                { to: "/admin/collections", label: "Add collection", icon: IconLayers },
              ].map((a) => (
                <Link
                  key={a.label}
                  to={a.to}
                  className="flex flex-col items-start gap-3 border border-line p-5 transition-colors duration-300 hover:border-espresso"
                >
                  <a.icon className="h-4.5 w-4.5 text-espresso/55" />
                  <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-espresso">
                    {a.label}
                  </span>
                </Link>
              ))}
            </div>
          </section>

          <section>
            <h2 className="serif border-b border-line pb-4 text-2xl font-medium text-espresso">
              Stock to attend to
            </h2>
            {lowStock.length === 0 ? (
              <p className="mt-4 text-[13px] font-light text-espresso/55">
                Every piece is well stocked.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {lowStock.slice(0, 5).map((p) => (
                  <li key={p.id} className="flex items-center gap-4 py-3">
                    <div className="h-11 w-9 shrink-0 overflow-hidden bg-parchment">
                      <SmartImage src={p.images[0]} alt={p.name} className="h-full w-full" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-light text-espresso">{p.name}</p>
                      <p className="text-[10.5px] font-light text-espresso/45">
                        {stockState(p) === "out" ? "No pairs remaining" : `${stockTotal(p)} pairs across sizes`}
                      </p>
                    </div>
                    <Link
                      to={`/admin/products/${p.id}/edit`}
                      className="label-caps shrink-0 text-bronze underline decoration-linedark underline-offset-4"
                    >
                      Edit
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {/* Featured & arrivals */}
      <section>
        <h2 className="serif border-b border-line pb-4 text-2xl font-medium text-espresso">
          Featured & new arrivals
        </h2>
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {[...featured, ...newArrivals]
            .filter((v, i, a) => a.findIndex((x) => x.id === v.id) === i)
            .slice(0, 6)
            .map((p) => (
              <Link
                key={p.id}
                to={`/admin/products/${p.id}/edit`}
                className="group"
              >
                <div className="aspect-[4/5] overflow-hidden bg-parchment">
                  <SmartImage
                    src={p.images[0]}
                    alt={p.name}
                    className="h-full w-full"
                  />
                </div>
                <p className="serif mt-2 truncate text-[13.5px] text-espresso">{p.name}</p>
                <p className="text-[10.5px] font-light text-espresso/50">
                  {categoryLabel(p.category)}
                </p>
              </Link>
            ))}
        </div>
      </section>

      {/* Recent activity */}
      <section>
        <h2 className="serif border-b border-line pb-4 text-2xl font-medium text-espresso">
          Recent product activity
        </h2>
        <ul className="divide-y divide-line">
          {activity.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
              <div className="flex min-w-0 items-center gap-4">
                <div className="h-11 w-9 shrink-0 overflow-hidden bg-parchment">
                  <SmartImage src={p.images[0]} alt={p.name} className="h-full w-full" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[13.5px] font-light text-espresso">{p.name}</p>
                  <p className="text-[10.5px] font-light text-espresso/45">
                    {p.sku} · {formatPrice(p.price)}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-5">
                <span className="text-[10.5px] font-light text-espresso/45">
                  {new Date(p.lastUpdated).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                  })}
                </span>
                <PublishPill status={p.status} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      {collections.length === 0 && (
        <p className="text-[12px] font-light text-espresso/45">
          Collections will appear once the seed catalogue is registered.
        </p>
      )}
    </div>
  );
}
