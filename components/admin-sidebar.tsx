"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { hasSupabaseConfig } from "@/lib/supabase/config";

const menuItems = [
  { label: "Today", href: "/admin" },
  { label: "Appointments", href: "/admin/appointments" },
  { label: "Time slots", href: "/admin/availability" },
  { label: "Services", href: "/admin/services" },
  { label: "FAQ", href: "/admin/faq" },
  { label: "Certificate", href: "/admin/certification" },
  { label: "Contact details", href: "/admin/settings" },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const handleSignOut = async () => {
    if (document.cookie.includes("demo_admin_session=true")) {
      document.cookie = "demo_admin_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;";
    } else if (hasSupabaseConfig) {
      const { error } = await createClient().auth.signOut();
      if (error) console.error("Sign out error:", error.message);
    }
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <aside className="flex shrink-0 flex-col gap-6 bg-ink px-5 py-6 text-ivory md:w-[248px] md:gap-8 md:py-8">
      <Link href="/admin" className="px-3">
        <span className="block font-serif text-[26px] font-semibold leading-tight">Hijama by Shanu</span>
        <span className="mt-1 block text-xs uppercase tracking-[0.16em] text-[#A79C8E]">Admin</span>
      </Link>
      <nav className="flex gap-1 overflow-x-auto text-[15px] font-medium md:flex-col">
        {menuItems.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`whitespace-nowrap rounded-[10px] px-3 py-3 transition-colors ${
                active ? "bg-ivory text-ink" : "text-[#E4DACB] hover:bg-white/10"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto hidden items-center justify-between border-t border-[#3D3630] px-3 pt-4 text-sm md:flex">
        <span>Asfan Shanu</span>
        <button type="button" onClick={handleSignOut} className="text-[#A79C8E] hover:text-ivory">
          Log out
        </button>
      </div>
      <button type="button" onClick={handleSignOut} className="self-start px-3 text-sm text-[#A79C8E] hover:text-ivory md:hidden">
        Log out
      </button>
    </aside>
  );
}
