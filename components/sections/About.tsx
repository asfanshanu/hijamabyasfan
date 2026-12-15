export default function About() {
  return (
    <section id="about" className="py-20 md:py-28 bg-background">
      <div className="mx-auto max-w-7xl px-6 md:px-12">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-20">
          <div className="flex flex-col space-y-6 lg:col-span-5">
            <span className="text-xs uppercase tracking-[0.2em] font-semibold text-muted-gold">
              The Therapist
            </span>
            <h2 className="text-4xl md:text-5xl font-serif text-deep-olive dark:text-soft-sage">
              Meet Asfan Shanu
            </h2>
          </div>
          <div className="stagger space-y-6 text-base md:text-lg text-foreground/80 leading-relaxed font-sans lg:col-span-7 lg:pt-10">
            <p>
              Over the past 2+ years I have worked with 100+ clients and served at multiple Hijama camps, which shaped how I approach every session today.
            </p>
            <p>
              There is no one-size-fits-all approach to care. Before anything begins, I take time to understand your concerns, comfort and health history.
            </p>
            <p>
              Every session is appointment-only, so you get my full attention, a clean setup and clear aftercare guidance, never a rushed visit.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
