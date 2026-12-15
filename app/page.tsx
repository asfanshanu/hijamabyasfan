import Navbar from "@/components/sections/Navbar";
import Hero from "@/components/sections/Hero";
import TrustIndicators from "@/components/sections/TrustIndicators";
import About from "@/components/sections/About";
import UnderstandingCupping from "@/components/sections/UnderstandingCupping";
import SessionProcess from "@/components/sections/SessionProcess";
import Services from "@/components/sections/Services";
import Certification from "@/components/sections/Certification";
import Booking from "@/components/sections/Booking";
import Faq from "@/components/sections/Faq";
import Contact from "@/components/sections/Contact";
import Footer from "@/components/sections/Footer";
import Reveal from "@/components/motion/Reveal";
import { getPublicAvailableSlots, requestAppointment } from "@/lib/actions/appointments";
import { 
  getAdminServices, 
  getAdminFaqs, 
  getAdminCertifications, 
  getAdminSiteSettings 
} from "@/lib/actions/settings";

// These values are fetched from Supabase at request time and must not be
// resolved while Next.js is generating static pages during the production build.
export const dynamic = "force-dynamic";

export default async function Home() {
  const todayIST = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  const slots = (await getPublicAvailableSlots()).filter((s) => s.appointment_date >= todayIST);
  
  // Retrieve dynamic site data from DB (Supabase / local JSON fallback)
  const services = await getAdminServices();
  const faqs = await getAdminFaqs();
  const certification = await getAdminCertifications();
  
  const siteSettingsRaw = await getAdminSiteSettings();
  const siteSettings = siteSettingsRaw ? {
    phone: siteSettingsRaw.phone || "",
    whatsapp: siteSettingsRaw.whatsapp || "",
    email: siteSettingsRaw.email || "",
    location: siteSettingsRaw.location || "Shirur, Karnataka, India",
  } : undefined;

  return (
    <div className="flex flex-col min-h-screen">
      {/* Navigation Header */}
      <Navbar />

      {/* Main Single Page Content */}
      <main className="flex-1">
        {/* 1. Hero Section */}
        <Hero />

        <Reveal><TrustIndicators /></Reveal>
        <Reveal><About /></Reveal>
        <Reveal><Certification certification={certification} /></Reveal>
        <Reveal><UnderstandingCupping /></Reveal>
        <Reveal><SessionProcess /></Reveal>
        <Reveal><Services services={services} /></Reveal>
        <Reveal><Booking availableSlots={slots} onRequestBooking={requestAppointment} /></Reveal>
        <Reveal><Faq faqs={faqs} /></Reveal>
        <Reveal><Contact contactInfo={siteSettings} /></Reveal>
      </main>

      {/* 12. Footer Section */}
      <Footer contactInfo={siteSettings} />
    </div>
  );
}
