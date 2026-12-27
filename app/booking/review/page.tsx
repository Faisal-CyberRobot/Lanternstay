import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ReviewActions } from "@/components/booking/ReviewActions";
import { Stepper } from "@/components/booking/Stepper";
import { Summary } from "@/components/booking/Summary";
import { Notice } from "@/components/ui/Notice";
import { addDays, formatDate } from "@/lib/dates";
import { datesHref, roomsHref, summaryOf } from "@/server/flow";
import { getDraft } from "@/server/services/drafts";
import { currentUser, draftToken } from "@/server/session";
import { one, type Query } from "@/server/stay";

export const metadata: Metadata = { title: "Review your booking" };

function Block({ title, edit, rows }: { title: string; edit: string; rows: [string, string][] }) {
  return (
    <section className="card pad col">
      <div className="row sp"><h2 className="h22">{title}</h2><Link className="btn t" href={edit} aria-label={`Edit ${title.toLowerCase()}`}>Edit</Link></div>
      <dl className="kv">{rows.map(([k, v]) => <div key={k} style={{ display: "contents" }}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </section>
  );
}

export default async function ReviewPage({ searchParams }: { searchParams: Promise<Query> }) {
  const draft = getDraft(await draftToken());
  if (!draft) redirect("/?notice=no-draft");
  if (Object.keys(draft.stayErrors).length) redirect(datesHref(draft));
  const user = await currentUser();
  if (!user || !draft.guest) redirect("/booking/guest?notice=need-guest");

  const g = draft.guest;
  const cancelBy = draft.rate.freeCancelDays === null ? null : addDays(draft.checkIn, -draft.rate.freeCancelDays);

  return (
    <>
      <Stepper step={3} roomsHref={roomsHref(draft)} />
      <div className="wrap split" style={{ paddingBlock: "32px 56px" }}>
        <div className="col t24" style={{ maxWidth: 720 }}>
          <div className="col t8"><h1>Check everything over</h1><p className="mu">Nothing is booked yet. We hold your room for 15 minutes when you continue.</p></div>
          <Notice code={one((await searchParams).notice)} />
          <Block title="Stay" edit={roomsHref(draft)} rows={[["Hotel", draft.hotel.name], ["Dates", `${formatDate(draft.checkIn, "short")} to ${formatDate(draft.checkOut, "short")}`], ["Room", `${draft.quantity} x ${draft.room.name}, ${draft.rate.name}`], ["Guests", String(draft.guests)]]} />
          <Block title="Guest" edit="/booking/guest" rows={[["Name", `${g.firstName} ${g.lastName}`], ["Email", g.email], ["Phone", g.phone], ["Country", g.country], ["Arrival", g.arrival], ["Requests", g.requests || "None"]]} />
          <section className="card pad col t8">
            <h2 className="h22">Cancellation</h2>
            <p>{cancelBy ? `Free until the end of ${formatDate(cancelBy)}, ${draft.hotel.city.name} time. After that the full amount is charged.` : "This rate is non-refundable. The full amount is charged."}</p>
          </section>
          <ReviewActions totalCents={draft.quote.totalCents} quotedCents={draft.quotedTotalCents} soldOut={draft.room.free < draft.quantity} rooms={roomsHref(draft)} roomName={draft.room.name} />
        </div>
        <Summary stay={summaryOf(draft)} />
      </div>
    </>
  );
}
