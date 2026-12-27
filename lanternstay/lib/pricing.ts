export type Quote = {
  nights: number; rooms: number; nightlyCents: number; nightlyAfterDiscountCents: number;
  subtotalCents: number; discountPct: number; discountCents: number; taxBps: number; taxCents: number; totalCents: number;
};

export function quote(input: { baseCents: number; deltaCents: number; discountPct: number; taxBps: number; nights: number; rooms: number }): Quote {
  const nightlyCents = input.baseCents + input.deltaCents;
  const subtotalCents = nightlyCents * input.nights * input.rooms;
  const discountCents = Math.round((subtotalCents * input.discountPct) / 100);
  const taxCents = Math.round(((subtotalCents - discountCents) * input.taxBps) / 10_000);
  return {
    nights: input.nights, rooms: input.rooms, nightlyCents,
    nightlyAfterDiscountCents: Math.round((nightlyCents * (100 - input.discountPct)) / 100),
    subtotalCents, discountPct: input.discountPct, discountCents, taxBps: input.taxBps, taxCents,
    totalCents: subtotalCents - discountCents + taxCents,
  };
}
