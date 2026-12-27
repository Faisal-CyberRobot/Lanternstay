import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { GuestForm } from "@/components/booking/GuestForm";
import { Stepper } from "@/components/booking/Stepper";
import { Summary } from "@/components/booking/Summary";
import { SignInGate } from "@/components/layout/Providers";
import { Notice } from "@/components/ui/Notice";
import { ARRIVALS, COUNTRIES } from "@/lib/schemas";
import { datesHref, roomsHref, summaryOf } from "@/server/flow";
import { getDraft } from "@/server/services/drafts";
import { currentUser, draftToken } from "@/server/session";
import { one, type Query } from "@/server/stay";

export const metadata: Metadata = { title: "Guest details" };

export default async function GuestPage({ searchParams }: { searchParams: Promise<Query> }) {
  const draft = getDraft(await draftToken());
  if (!draft) redirect("/?notice=no-draft");
  if (Object.keys(draft.stayErrors).length) redirect(datesHref(draft));
  const user = await currentUser();
  const initial = draft.guest ?? {
    firstName: user?.firstName ?? "", lastName: user?.lastName ?? "", email: user?.email ?? "", phone: user?.phone ?? "",
    country: (COUNTRIES as readonly string[]).includes(user?.country ?? "") ? user!.country : "", arrival: ARRIVALS[0], requests: "",
  };
  return (
    <>
      <Stepper step={2} roomsHref={roomsHref(draft)} />
      <div className="wrap split" style={{ paddingBlock: "32px 56px" }}>
        <div className="col t24" style={{ maxWidth: 720 }}>
          <div className="col t8"><h1>Who&apos;s staying?</h1><p className="mu">Enter the name of the person checking in, as it appears on their ID.</p></div>
          <Notice code={one((await searchParams).notice)} />
          {user ? (
            <>
              {!draft.guest && <div className="note ok">We filled this in from your profile. Changes here apply to this booking only.</div>}
              <GuestForm initial={initial} backHref={roomsHref(draft)} />
            </>
          ) : (
            <SignInGate title="Sign in to continue" text="Your room choice is saved. Sign in or create an account to add guest details." />
          )}
        </div>
        <Summary stay={summaryOf(draft)} />
      </div>
    </>
  );
}
