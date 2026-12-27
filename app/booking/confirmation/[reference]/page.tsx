import Link from "next/link";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CopyReference, PrintButton } from "@/components/booking/ConfirmationActions";
import { SignInGate } from "@/components/layout/Providers";
import { formatDate } from "@/lib/dates";
import { usd } from "@/lib/money";
import { getBooking, type Booking } from "@/server/services/bookings";
import { currentUser } from "@/server/session";

export const metadata: Metadata = { title: "Booking confirmation" };

export default async function ConfirmationPage({ params }: { params: Promise<{ reference: string }> }) {
  const user = await currentUser();
  if (!user) return <div className="wrap sec"><SignInGate title="Sign in to see this booking" text="Bookings are only shown to the person who made them." /></div>;
  let b: Booking;
  try { b = getBooking(user.id, (await params).reference); } catch { notFound(); }
  if (b.status === "held") redirect("/booking/payment");
  const s = b.snapshot, confirmed = b.status === "confirmed";
  const heading = confirmed ? (b.past ? `Your stay in ${s.city}` : `You're going to ${s.city}, ${b.guest.firstName}`) : b.status === "cancelled" ? "This booking was cancelled" : "This booking was not completed";

  return (
    <>
      <section className="mist">
        <div className="wrap sec split" style={{ alignItems: "center" }}>
          <div className="col t24">
            <span className={`pill ${confirmed ? "ok" : "er"}`}>{confirmed ? "Booking confirmed" : b.status === "cancelled" ? "Cancelled" : "Expired"}</span>
            <h1>{heading}</h1>
            <div className="col t8">
              <span className="lb">Booking reference</span>
              <div className="row wr"><span className="tag big" data-testid="reference">{b.reference}</span><CopyReference value={b.reference} /></div>
            </div>
            {confirmed && !b.past && <p className="mu">Show this reference at reception. It is also saved in My bookings.</p>}
          </div>
          <div className="below" style={{ height: 240, borderRadius: 14, overflow: "hidden" }}><img className="cover" src={s.image} alt={`${s.hotelName} seen from the street`} /></div>
        </div>
      </section>
      <div className="wrap sec split">
        <section className="col t24">
          <h2>Your stay</h2>
          <div className="g2 stack">
            <div className="card pad"><p className="mu sm">Check-in</p><h3>{formatDate(b.checkIn)}</h3><p>From 15:00</p></div>
            <div className="card pad"><p className="mu sm">Check-out</p><h3>{formatDate(b.checkOut)}</h3><p>By 11:00</p></div>
          </div>
          <dl className="kv">
            <dt>Hotel</dt><dd>{s.hotelName}</dd>
            <dt>Address</dt><dd>{s.address}</dd>
            <dt>Room</dt><dd>{b.quantity} x {s.roomName}, {s.rateName}{s.breakfast ? ", breakfast" : ""}</dd>
            <dt>Guest</dt><dd>{b.guest.firstName} {b.guest.lastName}, {b.guests} {b.guests === 1 ? "guest" : "guests"}</dd>
            <dt>Contact</dt><dd>{b.guest.email}<br />{b.guest.phone}</dd>
            <dt>Cancellation</dt><dd>{b.cancelBy ? `Free until the end of ${formatDate(b.cancelBy, "short")}` : "Non-refundable"}</dd>
          </dl>
        </section>
        <aside className="card pad col below">
          <h3>Payment</h3>
          <dl className="kv">
            <dt>{confirmed ? "Paid (simulated)" : b.status === "cancelled" ? "Refunded (simulated)" : "Not charged"}</dt><dd className="b">{usd(b.totalCents)}</dd>
            {s.last4 && <><dt>Test card</dt><dd>{s.brand} ending {s.last4}</dd></>}
          </dl>
          <Link className="btn no-print" href="/bookings">View my bookings</Link>
          <PrintButton />
        </aside>
      </div>
    </>
  );
}
