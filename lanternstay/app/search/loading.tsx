export default function Loading() {
  return (
    <div className="wrap sec col" aria-busy="true" aria-label="Loading hotels">
      {[0, 1, 2].map((i) => (
        <div key={i} className="card hcard"><div className="sk ph" style={{ minHeight: 160, borderRadius: 0 }} /><div className="pad col"><div className="sk" style={{ height: 22, width: "70%" }} /><div className="sk" style={{ height: 14, width: "40%" }} /><div className="sk" style={{ height: 14, width: "55%" }} /></div></div>
      ))}
    </div>
  );
}
