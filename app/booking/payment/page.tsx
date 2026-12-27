import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PaymentForm } from "@/components/booking/PaymentForm";
import { Stepper } from "@/components/booking/Stepper";
import { Summary } from "@/components/booking/Summary";
import { roomsHref, summaryOf } from "@/server/flow";
import { heldBooking, msUntil } from "@/server/services/bookings";
import { getDraft } from "@/server/services/drafts";
import { currentUser, draftToken } from "@/server/session";

export const metadata: Metadata = { title: "Payment" };

export default async function PaymentPage() {
  const draft = getDraft(await draftToken());
  // After a successful payment the draft is gone, so Back lands on My Bookings.
  if (!draft) redirect("/bookings?notice=no-draft");
  const user = await currentUser();
  if (!user || !draft.guest) redirect("/booking/guest?notice=need-guest");
  const held = heldBooking(user.id, draft.bookingId);
  if (!held || (held.status !== "held" && held.status !== "expired")) redirect("/booking/review?notice=need-review");

  return (
    <>
      <Stepper step={4} roomsHref={roomsHref(draft)} />
      <div className="wrap split" style={{ paddingBlock: "32px 56px" }}>
        <div className="col t24" style={{ maxWidth: 720 }}>
          <div className="col t8"><h1>Pay for your stay</h1><p className="mu">Your booking is confirmed as soon as the payment goes through.</p></div>
          <div className="note wa"><span><b>Simulated payment.</b> No money moves. Do not enter a real card; only the test cards below are accepted.</span></div>
          {held.status === "held" ? (
            <PaymentForm key={held.reference} reference={held.reference} totalCents={held.totalCents} msLeft={msUntil(held.holdExpiresAt)} payer={`${draft.guest.firstName} ${draft.guest.lastName}`} />
          ) : (
            <div className="empty"><div><h2 className="h22">Your 15-minute hold ended</h2><p className="mu">Nothing was charged. Go back to the review and we will check the room again.</p></div><Link className="btn" href="/booking/review">Back to review</Link></div>
          )}
        </div>
        <Summary stay={summaryOf(draft)} />
      </div>
    </>
  );
}
