import Link from "next/link";
import { Icon } from "@/components/ui/Icon";

export function Stepper({ step, roomsHref }: { step: 1 | 2 | 3 | 4; roomsHref: string }) {
  const steps = [["Room", roomsHref], ["Guest", "/booking/guest"], ["Review", "/booking/review"], ["Payment", "/booking/payment"]];
  return (
    <div style={{ borderBottom: "1px solid var(--color-line)" }}>
      <div className="wrap" style={{ paddingBlock: 8 }}>
        <ol className="steps" aria-label="Booking steps">
          {steps.map(([label, href], i) => {
            const n = i + 1, done = n < step;
            const inner = <><b>{done ? <Icon name="check" size={16} /> : n}</b><span className="lbl">{label}</span></>;
            return (
              <li key={label} className={done ? "done" : n === step ? "on" : ""} aria-current={n === step ? "step" : undefined}>
                {done ? <Link href={href} aria-label={`Back to step ${n}: ${label}`}>{inner}</Link> : <span className="row t8" style={{ minHeight: 44 }}>{inner}</span>}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
