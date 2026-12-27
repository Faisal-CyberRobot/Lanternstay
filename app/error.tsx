"use client";
export default function ErrorState({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="wrap sec">
      <div className="empty" role="alert"><div><h1>Something went wrong</h1><p className="mu">The page didn&apos;t load. Anything you already saved is still there.</p></div><button type="button" className="btn" onClick={reset}>Try again</button></div>
    </div>
  );
}
