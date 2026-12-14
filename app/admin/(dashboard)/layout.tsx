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
    try {
      const supabase = await createClient();
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        redirect("/admin/login");
      }

      // Verify the authorized admin email configuration
      const adminEmail = process.env.ADMIN_EMAIL || "asfan@example.com";
      if (user.email !== adminEmail) {
        redirect("/admin/login?error=unauthorized");
      }
    } catch {
      redirect("/admin/login");
    }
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
