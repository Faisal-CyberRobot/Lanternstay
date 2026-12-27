/** The only card numbers the simulated payment form accepts. */
export const TEST_CARDS = [
  { number: "4242 4242 4242 4242", token: "tok_success", label: "Payment succeeds" },
  { number: "4000 0000 0000 0002", token: "tok_declined", label: "Card declined" },
] as const;
export const findTestCard = (v: string) => TEST_CARDS.find((c) => c.number.replace(/\s/g, "") === v.replace(/\s/g, ""));
