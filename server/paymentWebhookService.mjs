import { HttpError } from "./orderService.mjs";

/**
 * Reconcile a verified Razorpay payment.captured event.
 * A payment-order mapping is created alongside the pending order by the
 * checkout-session flow: paymentOrderLinks/{razorpayOrderId} -> { orderId, uid }.
 * Event and order writes are atomic, so provider retries cannot double-process.
 */
export async function reconcileRazorpayCapturedEvent({ db, event, eventId }) {
  if (!/^[A-Za-z0-9_-]{8,100}$/.test(String(eventId ?? ""))) {
    throw new HttpError(400, "A valid Razorpay webhook event ID is required.");
  }
  if (event?.event !== "payment.captured") {
    return { accepted: true, ignored: true, reason: "unsupported_event" };
  }
  const payment = event?.payload?.payment?.entity;
  const razorpayOrderId = String(payment?.order_id ?? "");
  const paymentId = String(payment?.id ?? "");
  const amount = Number(payment?.amount);
  const currency = String(payment?.currency ?? "").toUpperCase();
  if (!/^order_[A-Za-z0-9]+$/.test(razorpayOrderId) ||
      !/^pay_[A-Za-z0-9]+$/.test(paymentId) ||
      !Number.isSafeInteger(amount) || amount < 100 ||
      !/^[A-Z]{3}$/.test(currency) || payment?.status !== "captured") {
    throw new HttpError(400, "The captured payment event is incomplete or invalid.");
  }

  const eventRef = db.doc(`razorpayWebhookEvents/${eventId}`);
  const linkRef = db.doc(`paymentOrderLinks/${razorpayOrderId}`);
  return db.runTransaction(async (transaction) => {
    const [eventSnapshot, linkSnapshot] = await Promise.all([
      transaction.get(eventRef),
      transaction.get(linkRef),
    ]);
    if (eventSnapshot.exists) return { accepted: true, duplicate: true };
    if (!linkSnapshot.exists) throw new HttpError(404, "No MOVA checkout is linked to this Razorpay order.");
    const link = linkSnapshot.data();
    const orderId = String(link.orderId ?? "");
    const uid = String(link.uid ?? "");
    if (!/^[A-Za-z0-9_-]{1,100}$/.test(orderId) || !uid) {
      throw new HttpError(409, "The payment-order link is invalid.");
    }
    const globalRef = db.doc(`orders/${orderId}`);
    const customerRef = db.doc(`users/${uid}/orders/${orderId}`);
    const [globalSnapshot, customerSnapshot] = await Promise.all([
      transaction.get(globalRef),
      transaction.get(customerRef),
    ]);
    if (!globalSnapshot.exists || !customerSnapshot.exists) {
      throw new HttpError(409, "The linked MOVA order records are incomplete.");
    }
    const order = globalSnapshot.data();
    if (order.uid !== uid || order.paymentMethod !== "razorpay" ||
        order.razorpayOrderId !== razorpayOrderId ||
        String(order.currency ?? "").toUpperCase() !== currency ||
        Math.round(Number(order.total) * 100) !== amount) {
      throw new HttpError(409, "The captured payment does not match the MOVA order.");
    }
    if (order.paymentStatus === "paid" && order.razorpayPaymentId === paymentId) {
      transaction.create(eventRef, { eventId, event: "payment.captured", paymentId, orderId, processedAt: new Date().toISOString() });
      return { accepted: true, alreadyPaid: true, orderId };
    }
    if (order.paymentStatus !== "pending") {
      throw new HttpError(409, "This MOVA order is not awaiting payment.");
    }
    const now = new Date().toISOString();
    const patch = {
      paymentStatus: "paid",
      paymentProvider: "razorpay",
      razorpayPaymentId: paymentId,
      paidAt: now,
      updatedAt: now,
    };
    transaction.update(globalRef, patch);
    transaction.update(customerRef, patch);
    transaction.create(eventRef, { eventId, event: "payment.captured", paymentId, orderId, processedAt: now });
    return { accepted: true, paid: true, orderId };
  });
}
