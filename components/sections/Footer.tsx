export interface ContactDetails {
  phone?: string;
  whatsapp?: string;
  email?: string;
  location?: string;
}

export default function Footer({ contactInfo }: { contactInfo?: ContactDetails }) {
  const { phone, whatsapp, email, location } = contactInfo ?? {};

  return (
    <footer id="contact" className="bg-ink text-ivory">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-6 border-t border-[#3D3630] px-6 py-10 md:px-10">
        <div>
          <div className="font-serif text-[26px] font-semibold">Hijama by Shanu</div>
          <div className="text-sm text-[#A79C8E]">{location || "Shirur, Karnataka"} · By appointment only</div>
        </div>
        <div className="flex flex-wrap gap-7 text-sm font-medium">
          {whatsapp && <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className="hover:text-clay-soft">WhatsApp</a>}
          {phone && <a href={`tel:${phone.replace(/\s/g, "")}`} className="hover:text-clay-soft">Call {phone}</a>}
          {email && <a href={`mailto:${email}`} className="hover:text-clay-soft">{email}</a>}
        </div>
      </div>
      <p className="mx-auto max-w-[1200px] px-6 pb-8 text-xs text-[#A79C8E] md:px-10">
        © {new Date().getFullYear()} Hijama by Shanu · Designed by{" "}
        <a href="https://shanuandco.com" target="_blank" rel="noopener noreferrer" className="hover:text-ivory">shanu&amp;co</a>
      </p>
    </footer>
  );
}
