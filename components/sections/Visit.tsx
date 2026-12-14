import Eyebrow from "./Eyebrow";

const steps = [
  { n: "i.", title: "We talk first", text: "Your health, comfort, and whether cupping suits you today." },
  { n: "ii.", title: "Clean setup", text: "Fresh covers, and single-use blades and cups opened in front of you." },
  { n: "iii.", title: "The session", text: "Suction adjusted to how you feel, from start to finish." },
  { n: "iv.", title: "Aftercare", text: "Simple guidance for the next 24 hours, and I'm a message away." },
];

export default function Visit() {
  return (
    <section className="bg-sand">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-14 px-6 py-24 md:px-10 md:py-[120px]">
        <div>
          <Eyebrow className="mb-5">Your visit</Eyebrow>
          <h2 className="text-5xl font-medium leading-none md:text-[68px]">What to expect</h2>
        </div>
        <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s) => (
            <li key={s.n} className="rounded-[14px] bg-ivory px-7 py-8">
              <div className="font-serif text-[44px] italic leading-none text-clay" aria-hidden="true">{s.n}</div>
              <h3 className="mb-2 mt-7 font-sans text-[17px] font-semibold">{s.title}</h3>
              <p className="text-[15px] text-body">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
