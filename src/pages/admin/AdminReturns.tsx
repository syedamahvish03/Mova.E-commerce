import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchAdminReturnRequests, updateAdminReturnStatus, type ReturnRequestRecord } from "@/lib/services/commerceApi";

const STATUS_ACTIONS: Record<ReturnRequestRecord["status"], Array<"approved" | "rejected" | "received">> = {
  requested: ["approved", "rejected"],
  approved: ["received"],
  rejected: [],
  received: [],
};

const LABELS: Record<string, string> = {
  requested: "Awaiting review",
  approved: "Approved",
  rejected: "Declined",
  received: "Received by atelier",
};

export function AdminReturns() {
  const [requests, setRequests] = useState<ReturnRequestRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try { setRequests(await fetchAdminReturnRequests()); }
    catch (loadError) { setError(loadError instanceof Error ? loadError.message : "Return requests could not be loaded."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const update = async (request: ReturnRequestRecord, status: "approved" | "rejected" | "received") => {
    if (savingId) return;
    setSavingId(request.id);
    setError("");
    try {
      const updated = await updateAdminReturnStatus(request.id, status);
      setRequests((current) => current.map((item) => item.id === request.id ? updated : item));
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "The return status could not be updated.");
    } finally { setSavingId(""); }
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label-caps text-espresso/45">Atelier · Aftercare</p>
          <h1 className="serif mt-2 text-3xl font-medium text-espresso md:text-4xl">Return requests</h1>
          <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-espresso/55">Review customer requests and record the decision. Labels and refunds remain separate manual workflows.</p>
        </div>
        <button type="button" onClick={() => void refresh()} disabled={loading} className="border border-linedark px-5 py-3 text-[10px] uppercase tracking-[0.18em] text-espresso disabled:opacity-50">
          {loading ? "Refreshing…" : "Refresh requests"}
        </button>
      </header>

      {error && <p role="alert" className="border border-[#b66b58]/40 bg-[#b66b58]/5 p-4 text-[12px] text-espresso">{error}</p>}
      {loading && <p className="py-10 text-[13px] text-espresso/55">Loading secure return records…</p>}
      {!loading && requests.length === 0 && !error && <div className="border border-line px-6 py-14 text-center"><p className="serif text-xl text-espresso">No return requests</p><p className="mt-2 text-[12px] text-espresso/50">New customer requests will appear here.</p></div>}

      <div className="space-y-4">
        {requests.map((request) => (
          <article key={request.id} className="border border-line bg-parchment/40 p-5 md:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="label-caps text-espresso/45">Order {request.orderNumber}</p>
                <p className="mt-2 text-[13px] text-espresso">{request.reason.replaceAll("_", " ")} · {new Date(request.createdAt).toLocaleString()}</p>
                <p className="mt-1 text-[10px] text-espresso/40">Request {request.id}</p>
              </div>
              <span className="border border-linedark px-3 py-1.5 text-[10px] uppercase tracking-[0.15em] text-espresso/70">{LABELS[request.status] ?? request.status}</span>
            </div>
            <div className="mt-4 border-y border-line py-4">
              {request.items.map((item, index) => (
                <p key={item.productId + item.size + index} className="py-1 text-[12px] text-espresso/70">{item.name} · Size {item.size} · Qty {item.quantity}</p>
              ))}
              {request.note && <p className="mt-3 text-[12px] leading-relaxed text-espresso/55">Customer note: {request.note}</p>}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11px] text-espresso/45">Updated {new Date(request.updatedAt).toLocaleString()}</p>
              <div className="flex flex-wrap gap-2">
                {STATUS_ACTIONS[request.status]?.map((status) => (
                  <button key={status} type="button" disabled={savingId === request.id} onClick={() => void update(request, status)} className={status === "rejected" ? "border border-linedark px-4 py-2.5 text-[10px] uppercase tracking-[0.14em] text-espresso/65 disabled:opacity-50" : "bg-espresso px-4 py-2.5 text-[10px] uppercase tracking-[0.14em] text-ivory disabled:opacity-50"}>
                    {savingId === request.id ? "Saving…" : status === "approved" ? "Approve" : status === "rejected" ? "Decline" : "Mark received"}
                  </button>
                ))}
                <Link to="/admin/orders" className="border border-linedark px-4 py-2.5 text-[10px] uppercase tracking-[0.14em] text-espresso/65">View orders</Link>
              </div>
            </div>
          </article>
        ))}
      </div>
      <p className="text-[11px] leading-relaxed text-espresso/45">Changing a request to approved, declined or received writes an audit event. This screen does not create a shipping label, authorise a refund or alter inventory.</p>
    </div>
  );
}
