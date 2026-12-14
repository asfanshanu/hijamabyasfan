const links = [
  { label: "About", href: "#about" },
  { label: "The practice", href: "#practice" },
  { label: "FAQ", href: "#faq" },
];

export default function Navbar() {
  return (
    <header className="mx-auto flex w-full max-w-[1200px] items-center justify-between gap-5 px-6 py-6 md:px-10 md:py-7">
      <a href="#top" className="font-serif text-2xl font-semibold leading-none md:text-[28px]">
        Hijama by Shanu
      </a>
      <nav className="flex items-center gap-8 text-sm font-medium">
        {links.map((l) => (
          <a key={l.href} href={l.href} className="hidden hover:text-clay md:inline">
            {l.label}
          </a>
        ))}
        <a href="#book" className="whitespace-nowrap rounded-full bg-ink px-5 py-3 text-ivory transition-colors hover:bg-clay">
          Book<span className="hidden sm:inline"> a session</span>
        </a>
      </nav>
    </header>
  );
}
