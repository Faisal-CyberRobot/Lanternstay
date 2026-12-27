const NOTICES: Record<string, string> = {
  "no-draft": "Choose a room first. Your earlier booking session has ended.",
  "need-guest": "Add the guest details before reviewing the booking.",
  "need-review": "Review the booking before paying.",
  dates: "Those dates are no longer valid. Choose new ones.",
};
export function Notice({ code }: { code?: string }) {
  return code && Object.hasOwn(NOTICES, code) ? <div className="note wa" role="status">{NOTICES[code]}</div> : null;
}
