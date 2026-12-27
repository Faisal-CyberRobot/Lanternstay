const PATHS = {
  check: "M5 12l5 5L20 7", clock: "M12 7v5l3 2M12 3a9 9 0 1 0 .01 0z", info: "M12 11v6M12 7.5v.5M12 3a9 9 0 1 0 .01 0z", menu: "M4 7h16M4 12h16M4 17h16",
  x: "M6 6l12 12M18 6L6 18", down: "M6 9l6 6 6-6", user: "M12 12a4 4 0 1 0-.01 0zM4 21q1-6 8-6t8 6", pin: "M12 21q-7-7-7-11a7 7 0 0 1 14 0q0 4-7 11zM12 12.5a2.5 2.5 0 1 0-.01 0z",
  star: "M12 3.5l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-3-5.3 3 1.1-6L3.4 9.8l6-.8z", left: "M15 6l-6 6 6 6", right: "M9 6l6 6-6 6",
};
export function Icon({ name, size = 20, fill = "none" }: { name: keyof typeof PATHS; size?: number; fill?: string }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
      <path d={PATHS[name]} />
    </svg>
  );
}
export function Stars({ n }: { n: number }) {
  return <span role="img" aria-label={`${n} stars`} style={{ display: "inline-flex", color: "#A86F00" }}>{Array.from({ length: n }, (_, i) => <Icon key={i} name="star" size={15} fill="currentColor" />)}</span>;
}
