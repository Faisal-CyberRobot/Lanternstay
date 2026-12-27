import type { Metadata } from "next";
import Link from "next/link";
import { BookingList, type Item } from "@/components/booking/BookingList";
import { SignInGate } from "@/components/layout/Providers";
import { listBookings } from "@/server/services/bookings";
import { currentUser } from "@/server/session";

export const metadata: Metadata = { title: "My bookings" };

export default async function BookingsPage() {
  const user = await currentUser();
  const items: Item[] = user ? listBookings(user.id).map((b) => ({
    reference: b.reference, hotelName: b.snapshot.hotelName, city: b.snapshot.city, image: b.snapshot.image, checkIn: b.checkIn, checkOut: b.checkOut,
    room: `${b.quantity} x ${b.snapshot.roomName}`, totalCents: b.totalCents, canCancel: b.canCancel, cancelBy: b.cancelBy,
    group: b.status === "cancelled" ? "Cancelled" : b.past ? "Past" : "Upcoming",
  })) : [];
  return (
    <div className="wrap col t24" style={{ paddingBlock: "40px 80px", maxWidth: 1048 }}>
      <h1>My bookings</h1>
      {user ? <BookingList items={items} /> : <SignInGate title="Sign in to see your bookings" text="Your reservations are saved to your account." />}
      <p className="mu">Planning another trip? <Link href="/">Search hotels</Link></p>
    </div>
  );
}
