import { type NextRequest } from "next/server";
import { updateSession } from "@/utils/supabase/middleware";

export function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Only admin pages need a session; the public site stays fast.
  matcher: ["/admin/:path*"],
};
