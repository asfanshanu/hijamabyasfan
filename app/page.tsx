import Navbar from "@/components/sections/Navbar";
import Hero from "@/components/sections/Hero";
import About from "@/components/sections/About";
import Practice from "@/components/sections/Practice";
import Visit from "@/components/sections/Visit";
import Faq from "@/components/sections/Faq";
import Booking from "@/components/sections/Booking";
import Footer from "@/components/sections/Footer";
import { getPublicAvailableSlots, requestAppointment } from "@/lib/actions/appointments";
import { getAdminFaqs, getAdminCertifications, getAdminSiteSettings } from "@/lib/actions/settings";

// Fetched from Supabase at request time, not during the static build.
export const dynamic = "force-dynamic";

export default async function Home() {
  const [slots, faqs, certification, settings] = await Promise.all([
    getPublicAvailableSlots(),
    getAdminFaqs(),
    getAdminCertifications(),
    getAdminSiteSettings(),
  ]);

  // Sessions are in India, so "today" is Indian time, not the server's.
  const todayIST = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  const upcomingSlots = slots.filter((s) => s.appointment_date >= todayIST);

  const contact = {
    phone: settings?.phone,
    whatsapp: settings?.whatsapp,
    email: settings?.email,
    location: settings?.location,
  };
  const whatsappHref = contact.whatsapp
    ? `https://wa.me/${contact.whatsapp}?text=${encodeURIComponent("Hi Asfan, I'd like to ask about a hijama session.")}`
    : undefined;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Hero whatsappHref={whatsappHref} />
        <About certification={certification} />
        <Practice />
        <Visit />
        <Faq faqs={faqs} />
        <Booking availableSlots={upcomingSlots} onRequestBooking={requestAppointment} whatsappHref={whatsappHref} />
      </main>
      <Footer contactInfo={contact} />
    </div>
  );
}
