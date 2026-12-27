"use client";
import { useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { Icon } from "@/components/ui/Icon";

export function Gallery({ images }: { images: { path: string; alt: string }[] }) {
  const [at, setAt] = useState<number | null>(null);
  const step = (d: number) => setAt((i) => ((i ?? 0) + d + images.length) % images.length);
  return (
    <>
      <div className="gal">
        {images.map((img, i) => (
          <button key={img.path} type="button" className="shot" onClick={() => setAt(i)} aria-label={`Enlarge image: ${img.alt}`}><img className="cover" src={img.path} alt="" /></button>
        ))}
        <button type="button" className="btn o" style={{ position: "absolute", right: 16, bottom: 16 }} onClick={() => setAt(0)}>All {images.length} images</button>
      </div>
      <Dialog open={at !== null} wide title={at === null ? "" : `Image ${at + 1} of ${images.length}`} onClose={() => setAt(null)}>
        {at !== null && (
          <div className="col" onKeyDown={(e) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); }}>
            <figure className="col t8"><img src={images[at].path} alt={images[at].alt} style={{ width: "100%", borderRadius: 8, aspectRatio: "8 / 5" }} /><figcaption className="mu">{images[at].alt}</figcaption></figure>
            <div className="row sp">
              <button type="button" className="btn o" onClick={() => step(-1)}><Icon name="left" />Previous</button>
              <button type="button" className="btn o" onClick={() => step(1)}>Next<Icon name="right" /></button>
            </div>
          </div>
        )}
      </Dialog>
    </>
  );
}
