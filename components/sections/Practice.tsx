import Image from "next/image";
import Eyebrow from "./Eyebrow";

const photos = [
  { src: "/images/pump-on-back.jpg", alt: "Hands applying a suction cup with a hand pump" },
  { src: "/images/back-top-view.jpg", alt: "Top view of a row of cups on a client's upper back" },
  { src: "/images/hands-glass-cup.jpg", alt: "Hands holding a clean glass cup" },
];

export default function Practice() {
  return (
    <section id="practice" className="mx-auto flex max-w-[1200px] scroll-mt-4 flex-col gap-16 px-6 py-24 md:px-10 md:py-[120px]">
      <div className="flex flex-wrap items-end gap-x-[72px] gap-y-8">
        <div className="min-w-0 flex-[1_1_460px]">
          <Eyebrow className="mb-5">The practice</Eyebrow>
          <h2 className="text-5xl font-medium leading-none md:text-[68px]">What is hijama?</h2>
        </div>
        <p className="min-w-0 flex-[1_1_420px] text-[17px] text-body">
          A traditional form of cupping. Cups create gentle suction on the skin; in hijama, a few tiny surface cuts are made and the cups draw out a small amount of blood.
        </p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {photos.map((p) => (
          <div key={p.src} className="relative aspect-[4/5] overflow-hidden rounded-[14px]">
            <Image src={p.src} alt={p.alt} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 380px" className="object-cover" />
          </div>
        ))}
      </div>
      <div className="grid gap-10 border-t border-line pt-10 md:grid-cols-3">
        <div>
          <h3 className="mb-2 text-3xl font-semibold">Hijama · wet cupping</h3>
          <p className="text-body">Suction, a few tiny surface cuts, then the cups go back on to draw a small amount of blood.</p>
        </div>
        <div>
          <h3 className="mb-2 text-3xl font-semibold">Dry cupping</h3>
          <p className="text-body">Suction only. No cuts, no blood. Often chosen for muscle tightness and relaxation.</p>
        </div>
        <p className="text-sm text-quiet">
          Cupping is a wellness practice, not medical treatment. If you&apos;re pregnant, on blood thinners, or have a heart or bleeding condition, check with your doctor first.
        </p>
      </div>
    </section>
  );
}
