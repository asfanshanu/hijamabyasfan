import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import AdminSidebar from "@/components/admin-sidebar";
import { isUsingDemo } from "@/lib/actions/db";

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  // The demo cookie only counts when no real database is connected; anyone can set a cookie.
  const isDemo = isUsingDemo() && cookieStore.get("demo_admin_session")?.value === "true";

  if (!isDemo) {
    let status: "ok" | "signed-out" | "not-admin" = "signed-out";
    try {
      const supabase = await createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        // Same rule the database uses: only accounts listed in admin_profiles are admins.
        const { data: profile } = await supabase.from("admin_profiles").select("id").eq("id", user.id).maybeSingle();
        status = profile ? "ok" : "not-admin";
      }
    } catch {
      status = "signed-out";
    }
    if (status === "signed-out") redirect("/admin/login");
    if (status === "not-admin") redirect("/admin/login?error=unauthorized");
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-ivory md:h-screen md:flex-row md:overflow-hidden">
      <AdminSidebar />
      <div className="flex flex-1 flex-col md:overflow-y-auto">
        {children}
      </div>
    </div>
  );
}
