import { Link } from "react-router-dom";
import { BRAND } from "@/lib/brand";
import { Reveal } from "@/components/ui/Reveal";

export function DeliveryReturns() {
  return (
    <div className="mx-auto max-w-[1100px] px-5 pb-28 pt-28 md:px-10 md:pt-36">
      <Reveal>
        <p className="label-luxe text-espresso/45">{BRAND.name} · Client care</p>
        <h1 className="serif mt-5 max-w-3xl text-5xl font-light leading-[1.08] text-espresso md:text-7xl">
          Delivery & <em className="italic">returns.</em>
        </h1>
        <p className="mt-7 max-w-2xl text-[15px] font-light leading-[1.9] text-espresso/60">
          Each order is prepared for delivery from India. Available destinations,
          courier services, shipping charges and delivery estimates will be confirmed
          at checkout once the route and parcel details are verified.
        </p>
      </Reveal>

      <div className="mt-16 divide-y divide-line border-y border-line">
        <section className="grid gap-5 py-9 md:grid-cols-[0.7fr_1.3fr]">
          <h2 className="serif text-3xl font-light text-espresso">Delivery</h2>
          <div className="space-y-3 text-[14px] font-light leading-[1.9] text-espresso/65">
            <p>Orders are dispatched from India. Delivery availability depends on the destination postal code, courier serviceability, parcel dimensions and customs requirements.</p>
            <p>Shipping charges and delivery estimates must be shown before an order is placed. If a destination or service cannot be verified, checkout will not offer a delivery promise for it.</p>
            <p>For international deliveries, import VAT, customs duties and carrier clearance charges may be payable by the recipient depending on the destination and the delivery terms displayed before purchase.</p>
          </div>
        </section>

        <section className="grid gap-5 py-9 md:grid-cols-[0.7fr_1.3fr]">
          <h2 className="serif text-3xl font-light text-espresso">Wrong or faulty items</h2>
          <div className="space-y-3 text-[14px] font-light leading-[1.9] text-espresso/65">
            <p>If MOVA sends the wrong item, or an item arrives damaged or defective, MOVA will cover the reasonable return-shipping cost and arrange an appropriate replacement or refund after review.</p>
            <p>Please keep the product and its packaging while the issue is being reviewed. Any evidence or return instructions will be requested through the customer-support channel.</p>
          </div>
        </section>

        <section className="grid gap-5 py-9 md:grid-cols-[0.7fr_1.3fr]">
          <h2 className="serif text-3xl font-light text-espresso">Size, fit & preference</h2>
          <div className="space-y-3 text-[14px] font-light leading-[1.9] text-espresso/65">
            <p>For a change of mind, size or fit preference, the customer is responsible for the disclosed, reasonable return-shipping charge. No additional restocking fee is intended.</p>
            <p>Any return conditions, eligibility requirements, return address, charge and refund timing must be clearly confirmed before a purchase is accepted. Mandatory consumer rights in the customer's location always take precedence over this summary.</p>
          </div>
        </section>
      </div>

      <p className="mt-8 max-w-3xl text-[12px] font-light leading-[1.8] text-espresso/45">
        This page describes MOVA's intended customer-care approach. It is not the complete legal returns policy. Country-specific terms, support contact details, return windows, refund timelines and customs handling must be finalised before live orders are enabled.
      </p>
      <Link to="/shop" className="label-caps mt-10 inline-flex border-b border-espresso/30 pb-2 text-espresso transition-colors hover:text-bronze">Continue exploring</Link>
    </div>
  );
}
