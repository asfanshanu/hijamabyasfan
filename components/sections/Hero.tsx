import Image from "next/image";
import Eyebrow from "./Eyebrow";

const facts = [
  { value: "2+ yrs", label: "in practice" },
  { value: "100+", label: "clients cared for" },
  { value: "NBVTE", label: "certified, 2024" },
];

export default function Hero({ whatsappHref }: { whatsappHref?: string }) {
  return (
    <section id="top" className="mx-auto flex w-full max-w-[1200px] flex-wrap items-end gap-14 px-6 pb-24 pt-8 md:gap-[72px] md:px-10 md:pb-[120px] md:pt-12">
      <div className="flex min-w-0 flex-[1_1_560px] flex-col gap-8 md:pb-6">
        <Eyebrow>Certified cupping therapist · Shirur, Karnataka</Eyebrow>
        <h1 className="text-6xl font-medium leading-[0.95] tracking-[-0.02em] md:text-[104px]">
          Traditional hijama, <em className="text-clay">gently</em> done.
        </h1>
        <p className="max-w-[480px] text-lg text-body md:text-[19px]">
          Private, appointment-only cupping sessions with Asfan Shanu. Every step explained, every tool clean, never rushed.
        </p>
        <div className="flex flex-wrap items-center gap-6">
          <a href="#book" className="rounded-full bg-clay px-8 py-4 font-semibold text-white transition-colors hover:bg-ink">
            Book a session
          </a>
          {whatsappHref && (
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="font-semibold underline-offset-[6px] hover:text-clay hover:underline">
              Ask on WhatsApp →
            </a>
          )}
        </div>
        <dl className="flex flex-wrap gap-10 border-t border-line pt-7">
          {facts.map((f) => (
            <div key={f.label}>
              <dt className="sr-only">{f.label}</dt>
              <dd className="font-serif text-4xl font-semibold leading-none">{f.value}</dd>
              <dd className="mt-1.5 text-[13px] text-quiet">{f.label}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="relative aspect-[3/4] min-w-[260px] flex-[0_1_420px] overflow-hidden rounded-t-full rounded-b-[14px]">
        <Image
          src="/images/cups-on-back.jpg"
          alt="Glass cups placed along a client's back"
          fill
          priority
          sizes="(max-width: 768px) 100vw, 420px"
          className="object-cover object-[40%_center]"
        />
      </div>
    </section>
  );
}
