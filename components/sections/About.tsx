import Eyebrow from "./Eyebrow";

export interface CertificationData {
  id: string;
  certificate_name: string;
  issuing_organisation: string;
  certification_year: number;
  certificate_image_url: string;
  is_active: boolean;
}

export default function About({ certification }: { certification?: CertificationData | null }) {
  const cert = certification?.is_active ? certification : null;

  return (
    <section id="about" className="scroll-mt-4 bg-sand">
      <div className="mx-auto flex max-w-[1200px] flex-wrap gap-12 px-6 py-24 md:gap-[72px] md:px-10 md:py-[120px]">
        <div className="min-w-0 flex-[1_1_460px]">
          <Eyebrow className="mb-6">About Asfan</Eyebrow>
          <p className="font-serif text-4xl font-medium leading-[1.12] md:text-[46px]">
            “Every session starts with a conversation, <em>not</em> with the cups.”
          </p>
        </div>
        <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-5 md:pt-11">
          <p className="text-[17px] text-body">
            I&apos;ve practised cupping for over two years, with 100+ clients and several hijama camps. Before anything begins, I take time to understand your health and what you&apos;re hoping for.
          </p>
          <p className="text-[17px] text-body">Sessions are appointment-only, so you always have my full attention.</p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-4 rounded-[14px] bg-ivory px-7 py-6">
            <div>
              <div className="font-semibold">{cert?.certificate_name || "Diploma in Cupping Therapy"}</div>
              <div className="text-sm text-quiet">
                {cert ? `${cert.issuing_organisation} · ${cert.certification_year}` : "NBVTE · Zeal Academy · 2024"}
              </div>
            </div>
            {cert?.certificate_image_url && (
              <a href={cert.certificate_image_url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-clay hover:underline">
                View certificate →
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
