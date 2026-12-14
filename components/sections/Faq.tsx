import Eyebrow from "./Eyebrow";

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  display_order: number;
  is_active: boolean;
}

const defaultFaqs: Pick<FAQItem, "id" | "question" | "answer">[] = [
  { id: "1", question: "How long is a session?", answer: "About 45 to 60 minutes, including the chat beforehand and aftercare." },
  { id: "2", question: "How should I prepare?", answer: "Eat lightly 2–3 hours before, drink water, shower, and wear something comfortable." },
  { id: "3", question: "What about after?", answer: "Keep the area covered and warm. Skip hard workouts, swimming and cold baths for 24 hours." },
  { id: "4", question: "Who should check with a doctor first?", answer: "Anyone pregnant, on blood thinners, or with a heart, bleeding or skin condition." },
  { id: "5", question: "Where are sessions held?", answer: "A private, prepared room in Shirur. You'll get the address once your booking is confirmed." },
];

export default function Faq({ faqs }: { faqs?: FAQItem[] }) {
  const active = (faqs ?? []).filter((f) => f.is_active).sort((a, b) => a.display_order - b.display_order);
  const list = active.length > 0 ? active : defaultFaqs;

  return (
    <section id="faq" className="mx-auto flex max-w-[1200px] scroll-mt-4 flex-wrap gap-x-[72px] gap-y-12 px-6 py-24 md:px-10 md:py-[120px]">
      <div className="min-w-0 flex-[1_1_320px]">
        <Eyebrow className="mb-5">FAQ</Eyebrow>
        <h2 className="text-5xl font-medium leading-none md:text-[68px]">Good to know</h2>
      </div>
      <div className="min-w-0 flex-[2_1_560px] border-b border-line">
        {list.map((f, i) => (
          <details key={f.id} open={i === 0} className="group border-t border-line py-6">
            <summary className="flex items-center justify-between gap-6 text-lg font-semibold">
              {f.question}
              <span aria-hidden="true" className="text-2xl font-normal text-clay transition-transform group-open:rotate-45">+</span>
            </summary>
            <p className="mt-2.5 text-body">{f.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
