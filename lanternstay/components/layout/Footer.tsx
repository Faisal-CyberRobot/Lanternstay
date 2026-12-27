import Link from "next/link";
export function Footer() {
  return (
    <footer className="foot">
      <div className="wrap in">
        <div className="col t8"><h3 style={{ color: "#fff" }}>Lanternstay</h3><p>A small, hand-picked set of city hotels.</p><p className="sm">Demo project. Hotels and reviews are fictional and no payments are taken.</p></div>
        <nav aria-label="Destinations"><Link href="/search?destination=Lisbon">Lisbon</Link><Link href="/search?destination=Kyoto">Kyoto</Link><Link href="/search?destination=New+York">New York</Link></nav>
        <nav aria-label="Your account"><Link href="/bookings">My bookings</Link><Link href="/account">Profile</Link></nav>
      </div>
    </footer>
  );
}
