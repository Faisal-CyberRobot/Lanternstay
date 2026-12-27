import type { Metadata } from "next";
import Link from "next/link";
import { DetailsForm, PasswordForm, SignOutButton } from "@/components/account/ProfileForms";
import { SignInGate } from "@/components/layout/Providers";
import { listBookings } from "@/server/services/bookings";
import { currentUser } from "@/server/session";

export const metadata: Metadata = { title: "Your profile" };

export default async function AccountPage() {
  const user = await currentUser();
  if (!user) return <div className="wrap sec col"><h1>Your profile</h1><SignInGate title="Sign in to see your profile" text="Your details are used to fill in the guest form when you book." /></div>;
  const upcoming = listBookings(user.id).filter((b) => b.status === "confirmed" && !b.past).length;
  const { firstName, lastName, email, phone, country } = user;
  return (
    <div className="wrap split" style={{ paddingBlock: "40px 80px", maxWidth: 1088 }}>
      <div className="col t40">
        <h1>Your profile</h1>
        <section className="col">
          <div><h2>Personal details</h2><p className="mu">Used to fill in the guest form when you book.</p></div>
          <DetailsForm key={user.id} initial={{ firstName, lastName, email, phone, country }} />
        </section>
        <div className="hr" />
        <section className="col"><h2>Change password</h2><PasswordForm /></section>
      </div>
      <aside className="card pad col below">
        <h3>{firstName} {lastName}</h3>
        <p className="mu sm">Member since {new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(user.createdAt)}<br />{upcoming} upcoming {upcoming === 1 ? "stay" : "stays"}</p>
        <Link className="btn o" href="/bookings">My bookings</Link>
        <SignOutButton />
      </aside>
    </div>
  );
}
