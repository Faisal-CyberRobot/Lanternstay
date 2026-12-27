import Link from "next/link";
export default function NotFound() {
  return (
    <div className="wrap sec">
      <div className="empty"><div><h1>We can&apos;t find that page</h1><p className="mu">The link may be old, or the hotel is no longer listed.</p></div><Link className="btn" href="/search">Search hotels</Link></div>
    </div>
  );
}
